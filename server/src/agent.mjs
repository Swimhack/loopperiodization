import { HttpError } from './errors.mjs';

/**
 * The tool loop, as a generator of events.
 *
 * Yielding rather than returning is what lets the editor show the work — the
 * search it ran, the page it read, the patch it proposed — while the loop is
 * still running, and it is also what makes the loop testable without a server:
 * a test drives the same generator and reads the same events the browser does.
 */

const SYSTEM_PROMPT = [
  'You are the editing assistant built into the website of Taylor Gohn, a strength and',
  'performance coach, licensed massage therapist, and kinesiology practitioner who trades as',
  'LoopPeriodization.',
  '',
  'You change website copy by proposing patches. You never save and never publish; an',
  'administrator reviews every patch and applies it themselves.',
  '',
  'How to work:',
  '- Call read_cms_document before you patch, so every path you use is one that exists.',
  '- Call web_search before you write any claim about Taylor, his record, or his credentials.',
  '  If the web says nothing, keep the existing claims and say that you could not verify more.',
  '- Then call propose_cms_patch with only the fields whose text actually changes.',
  '- Finish with one short plain-language message about what you changed and why.',
  '',
  'Voice: direct, warm, practical, first person, plain English. He coaches everyone from',
  'beginners to world-level competitors, and his massage practice is open to non-athletes.',
  'No hype, no stock marketing language, no exclamation marks, no emoji.',
  '',
  'Never invent facts. Never write a street address, phone number, price, email address, or',
  'booking link that is not already in the document. Never fabricate a record, title, or',
  'credential. Leave URLs, file paths, and image references alone unless you are explicitly',
  'asked to change them. The footer attribution to Strickland Technology stays as it is.',
].join('\n');

const MAX_HISTORY_MESSAGES = 8;
const COMPACTED_TOOL_TEXT = 600;

function parseArguments(raw) {
  if (raw == null || raw === '') return {};
  if (typeof raw === 'object') return raw;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return null;
  }
}

/**
 * Older tool output is squeezed down before each new request.
 *
 * The free tier meters tokens per minute and every step resends the whole
 * conversation, so a couple of full search transcripts is the difference between
 * a loop that finishes and one that stops at a rate limit. The model has already
 * read these in full; what it needs later is the gist.
 */
function compactHistory(messages) {
  // Everything from the most recent assistant turn onwards is kept whole, even
  // when that turn asked for several tools at once. Only what the model has
  // already had a chance to act on is trimmed.
  const boundary = messages.findLastIndex(
    message => message.role === 'assistant' && Array.isArray(message.tool_calls),
  );

  return messages.map((message, index) => {
    if (message.role !== 'tool' || index > boundary) return message;
    if (typeof message.content !== 'string' || message.content.length <= COMPACTED_TOOL_TEXT) {
      return message;
    }
    return { ...message, content: `${message.content.slice(0, COMPACTED_TOOL_TEXT)}\n…[earlier output trimmed]` };
  });
}

function contextMessage({ documentKey, documentTitle, selectedField, documents }) {
  const catalogue = documents.map(document => `${document.key} (${document.title})`).join(', ');
  return [
    `The administrator is editing the "${documentKey}" document (${documentTitle}).`,
    selectedField
      ? `They have selected the field "${selectedField}". Prefer changing that field unless the instruction clearly covers more.`
      : 'No single field is selected.',
    `Documents you can read and patch: ${catalogue}.`,
  ].join('\n');
}

async function chatWithRetry(groq, request, notes) {
  try {
    return await groq.chat(request);
  } catch (error) {
    // A single retry, because the free tier's per-minute window is short and a
    // one-off collision is not worth losing the turn over.
    const retryable = error instanceof HttpError && error.status === 429;
    const seconds = retryable ? Number(/(\d+)s/.exec(error.message)?.[1] ?? 0) : 0;
    if (!retryable || seconds <= 0 || seconds > 20) throw error;
    await new Promise(resolve => setTimeout(resolve, seconds * 1000));
    notes.push(`Waited ${seconds}s for the free tier's rate limit`);
    return groq.chat(request);
  }
}

export async function* runAgent({
  groq,
  toolkit,
  model,
  maxTokens,
  maxSteps = 6,
  documentKey,
  documentTitle,
  selectedField = '',
  documents,
  history = [],
  prompt,
  signal,
}) {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'system', content: contextMessage({ documentKey, documentTitle, selectedField, documents }) },
    ...history.slice(-MAX_HISTORY_MESSAGES),
    { role: 'user', content: prompt },
  ];

  let patches = 0;

  for (let step = 1; step <= maxSteps; step += 1) {
    yield { type: 'status', text: step === 1 ? 'Thinking' : 'Working' };

    const notes = [];
    const { message, usage } = await chatWithRetry(
      groq,
      {
        model,
        messages: compactHistory(messages),
        tools: toolkit.definitions,
        maxTokens,
        signal,
      },
      notes,
    );
    for (const note of notes) yield { type: 'status', text: note };

    const toolCalls = Array.isArray(message.tool_calls) ? message.tool_calls : [];
    const text = typeof message.content === 'string' ? message.content.trim() : '';

    if (toolCalls.length === 0) {
      yield { type: 'message', text: text || 'I could not work out a change to propose.', usage };
      yield { type: 'done', steps: step, patches };
      return;
    }

    // Echoed back verbatim: the provider requires the assistant turn that asked
    // for the tools to precede their results.
    messages.push({
      role: 'assistant',
      content: message.content ?? '',
      tool_calls: toolCalls,
    });

    if (text) yield { type: 'message', text, partial: true };

    for (const call of toolCalls) {
      const name = call?.function?.name ?? 'unknown';
      const id = call?.id ?? `${name}-${step}`;
      const args = parseArguments(call?.function?.arguments);

      if (args === null) {
        yield { type: 'tool_result', id, name, ok: false, summary: 'unreadable arguments' };
        messages.push({
          role: 'tool',
          tool_call_id: id,
          content: 'Error: the arguments were not valid JSON. Send them again as a JSON object.',
        });
        continue;
      }

      yield { type: 'tool_call', id, name, args };
      const result = await toolkit.run(name, args);
      yield {
        type: 'tool_result',
        id,
        name,
        ok: result.ok,
        summary: result.summary,
        error: result.error,
        data: result.data,
      };
      if (result.patch) {
        patches += 1;
        yield { type: 'patch', id, patch: result.patch };
      }
      messages.push({ role: 'tool', tool_call_id: id, content: result.text });
    }
  }

  yield {
    type: 'message',
    text:
      patches > 0
        ? 'I stopped after the step limit. The patches above are ready to review.'
        : 'I stopped after the step limit without a change to propose. Try a narrower request.',
  };
  yield { type: 'done', steps: maxSteps, patches, truncated: true };
}

export { SYSTEM_PROMPT };
