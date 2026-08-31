import { config } from './config.mjs';
import { HttpError } from './http.mjs';

/**
 * Minimal Groq chat-completions client.
 *
 * The API key lives in the server environment and is never returned to a
 * browser, so an administrator does not need — and cannot supply — a key of
 * their own. `fetchImpl` is injected so the tool loop can be tested without a
 * network.
 */

export function aiConfigured() {
  return config.ai.apiKey.length > 0;
}

export function assertAiConfigured() {
  if (!aiConfigured()) {
    throw new HttpError(503, 'AI editing is not configured on this server (GROQ_API_KEY is unset)');
  }
}

export async function groqChat(request, { fetchImpl = globalThis.fetch, timeoutMs } = {}) {
  assertAiConfigured();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs ?? config.ai.timeoutMs);

  let response;
  try {
    response = await fetchImpl(`${config.ai.baseUrl}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${config.ai.apiKey}`,
      },
      body: JSON.stringify({
        max_completion_tokens: config.ai.maxTokens,
        temperature: 0.3,
        ...request,
      }),
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw new HttpError(504, 'The AI request timed out');
    throw new HttpError(502, 'Could not reach the AI service');
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    // Provider messages can name a real problem (model retired, quota spent)
    // that the administrator needs to see. They never contain the key.
    let detail = '';
    try {
      const body = await response.json();
      const message = body?.error?.message;
      if (typeof message === 'string') detail = `: ${message.slice(0, 300)}`;
    } catch {
      detail = '';
    }
    if (response.status === 401 || response.status === 403) {
      throw new HttpError(502, `The server's Groq API key was rejected${detail}`);
    }
    if (response.status === 429) throw new HttpError(429, `Groq rate limit reached${detail}`);
    throw new HttpError(502, `AI request failed (${response.status})${detail}`);
  }

  const body = await response.json().catch(() => null);
  const message = body?.choices?.[0]?.message;
  if (!message) throw new HttpError(502, 'The AI service returned an unusable response');

  return { message, finishReason: body.choices[0].finish_reason ?? null, raw: body };
}
