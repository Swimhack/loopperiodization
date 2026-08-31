import { HttpError } from './errors.mjs';

/**
 * Groq's OpenAI-compatible surface, narrowed to the two calls the editor makes.
 *
 * `chat` drives the tool loop against a function-calling model. `search` asks a
 * Groq compound system a question and lets Groq run the web search server-side,
 * which is why the editor can search the web with one credential instead of a
 * separate search provider account.
 *
 * The key is passed in rather than read here, so nothing in this module can be
 * imported into a context that quietly acquires a credential.
 */
export function createGroqClient({ apiKey, baseUrl, timeoutMs, fetchImpl = fetch }) {
  if (!apiKey) throw new HttpError(503, 'Server-side AI is not configured');

  async function post(body, { signal } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort, { once: true });

    let response;
    try {
      response = await fetchImpl(`${baseUrl}/chat/completions`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(body),
      });
    } catch (error) {
      if (error?.name === 'AbortError') throw new HttpError(504, 'The AI request timed out');
      throw new HttpError(502, 'Could not reach the AI service');
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
    }

    if (!response.ok) {
      let detail = '';
      try {
        const payload = await response.json();
        const message = payload?.error?.message;
        if (typeof message === 'string') detail = `: ${message.slice(0, 300)}`;
      } catch {
        detail = '';
      }
      // 401 here is the server's own key, not anything the administrator typed,
      // so it is reported as a configuration fault rather than a credential
      // prompt.
      if (response.status === 401 || response.status === 403) {
        throw new HttpError(503, 'The server\'s AI credential was rejected. Check GROQ_API_KEY.');
      }
      if (response.status === 429) {
        const retryAfter = response.headers?.get?.('retry-after');
        const wait = retryAfter ? ` Try again in ${retryAfter}s.` : ' Try again shortly.';
        throw new HttpError(429, `The free AI tier is rate limited.${wait}`);
      }
      throw new HttpError(502, `AI request failed (${response.status})${detail}`);
    }

    const payload = await response.json().catch(() => null);
    const message = payload?.choices?.[0]?.message;
    if (!message) throw new HttpError(502, 'The AI service returned no message');
    return { message, usage: payload.usage ?? null };
  }

  return {
    chat({ model, messages, tools, maxTokens, signal }) {
      const body = {
        model,
        messages,
        max_completion_tokens: maxTokens,
        temperature: 0.3,
      };
      if (tools?.length) {
        body.tools = tools;
        body.tool_choice = 'auto';
      }
      return post(body, { signal });
    },

    /**
     * Compound systems decide for themselves when to search and report what
     * they ran in `executed_tools`, which is where the citations the chat shows
     * come from.
     */
    async search({ model, query, maxTokens, signal }) {
      const { message } = await post(
        {
          model,
          max_completion_tokens: maxTokens,
          messages: [
            {
              role: 'system',
              content:
                'Answer using current web sources. Be factual and concise. ' +
                'If the sources disagree or say nothing about the subject, say so plainly ' +
                'rather than guessing.',
            },
            { role: 'user', content: query },
          ],
        },
        { signal },
      );

      const executed = Array.isArray(message.executed_tools) ? message.executed_tools : [];
      const results = [];
      for (const tool of executed) {
        const raw = tool?.search_results;
        const list = Array.isArray(raw) ? raw : Array.isArray(raw?.results) ? raw.results : [];
        for (const item of list) {
          if (!item?.url) continue;
          results.push({
            title: String(item.title ?? item.url).slice(0, 200),
            url: String(item.url).slice(0, 500),
            snippet: String(item.content ?? item.snippet ?? '').slice(0, 600),
            score: typeof item.score === 'number' ? item.score : null,
          });
        }
      }

      return {
        answer: typeof message.content === 'string' ? message.content : '',
        results: results.slice(0, 8),
        searched: executed.length > 0,
      };
    },
  };
}
