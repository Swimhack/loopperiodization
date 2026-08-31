import { config } from './config.mjs';
import { HttpError } from './http.mjs';
import { sameShape } from './shape.mjs';

export { sameShape };

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_VERSION = '2023-06-01';

/**
 * The model may rewrite text, and nothing else. See shape.mjs.
 */
function extractJson(text) {
  const trimmed = String(text ?? '').trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  const body = fenced ? fenced[1] : trimmed;
  try {
    return JSON.parse(body);
  } catch {
    const first = body.indexOf('{');
    const last = body.lastIndexOf('}');
    if (first === -1 || last <= first) return null;
    try {
      return JSON.parse(body.slice(first, last + 1));
    } catch {
      return null;
    }
  }
}

function buildPrompt({ documentTitle, selectedField, content, prompt }) {
  const focus = selectedField
    ? `The administrator is focused on the field "${selectedField}". Prefer changing that field unless the instruction clearly covers more.`
    : 'No single field is selected.';

  return [
    `Document: ${documentTitle}`,
    focus,
    '',
    'Current content as JSON:',
    JSON.stringify(content, null, 2),
    '',
    `Instruction: ${prompt}`,
    '',
    'Return the complete updated JSON document and nothing else.',
  ].join('\n');
}

const SYSTEM_PROMPT = [
  'You edit website copy held as a JSON document.',
  'Return only the complete updated JSON document, with no commentary and no code fence.',
  'You must preserve the exact structure: the same keys, the same nesting, the same array lengths, and the same value types.',
  'Only the text of string values may change. Never add, remove, or rename a key. Never add or remove an array element.',
  'Leave URLs, file paths, and image references exactly as they are unless explicitly asked to change them.',
].join(' ');

export async function editContent({ apiKey, documentTitle, selectedField, content, prompt }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.ai.anthropic.timeoutMs);

  let response;
  try {
    response = await fetch(ANTHROPIC_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': ANTHROPIC_VERSION,
      },
      body: JSON.stringify({
        model: config.ai.anthropic.model,
        max_tokens: config.ai.anthropic.maxTokens,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: buildPrompt({ documentTitle, selectedField, content, prompt }) }],
      }),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw new HttpError(504, 'The AI request timed out');
    throw new HttpError(502, 'Could not reach the AI service');
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    // Anthropic's message may name the key's problem (invalid, out of credit),
    // which the administrator needs, but it is theirs and never logged here.
    let detail = '';
    try {
      const body = await response.json();
      detail = body?.error?.message ? `: ${body.error.message}` : '';
    } catch {
      detail = '';
    }
    if (response.status === 401) throw new HttpError(401, `The Anthropic API key was rejected${detail}`);
    if (response.status === 429) throw new HttpError(429, `Anthropic rate limit reached${detail}`);
    throw new HttpError(502, `AI request failed (${response.status})${detail}`);
  }

  const body = await response.json();
  const text = Array.isArray(body?.content)
    ? body.content.filter(part => part?.type === 'text').map(part => part.text).join('')
    : '';

  const edited = extractJson(text);
  if (!edited || typeof edited !== 'object' || Array.isArray(edited)) {
    throw new HttpError(502, 'The AI response was not a JSON document');
  }
  if (!sameShape(content, edited)) {
    throw new HttpError(422, 'The AI response changed the document structure and was rejected');
  }

  return edited;
}
