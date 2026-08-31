import { config } from './config.mjs';
import { readDraftDocument } from './cms.mjs';
import { groqChat } from './groq.mjs';
import { HttpError } from './http.mjs';
import { TOOL_SCHEMAS, runTool } from './agent-tools.mjs';
import { getAtPath } from './patch.mjs';

/**
 * The editor agent: a bounded tool loop over one CMS document.
 *
 * It runs entirely on the server. The browser sends a prompt and the draft the
 * administrator is looking at, and receives a stream of events describing what
 * the model did. Nothing it produces is saved or published; a proposal comes
 * back as a new draft object for the administrator to accept.
 */

const VOICE = [
  'You are writing as Taylor Gohn, a performance coach, licensed massage therapist, and kinesiology practitioner, in the first person.',
  'The voice is direct, plain, and grounded in the work. No hype, no marketing superlatives, no exclamation marks, no emoji.',
  'Never invent a credential, record, result, client, price, address, or phone number. If a claim is not already in the content and you cannot verify it with web_search, leave it out and say so.',
  'Never write a placeholder address or phone number of any kind.',
  'Leave the footer attribution to Strickland Technology exactly as it is.',
  'Leave URLs, file paths, image references, and email addresses exactly as they are unless the administrator asks you to change one.',
].join(' ');

function systemPrompt({ documentKey, documentTitle, documentDescription, otherKeys }) {
  return [
    'You are the editing assistant built into the LoopPeriodization website.',
    '',
    VOICE,
    '',
    `The administrator has the "${documentTitle}" section open. Its key is "${documentKey}"${
      documentDescription ? `: ${documentDescription}` : ''
    }.`,
    otherKeys.length
      ? `Other sections you can read with read_cms_document: ${otherKeys.join(', ')}.`
      : '',
    '',
    'How to work:',
    '- propose_cms_patch is the only way to change anything, and it only reaches the open section. If the administrator wants a different section changed, say which one they need to open.',
    '- You may only rewrite fields that already exist, and a value keeps its type. You cannot add, remove, rename, or reorder anything.',
    '- Check facts with web_search, and read a page with fetch_url, before writing anything you are not certain of.',
    '- Rewrite the least you can. Leave fields the administrator did not ask about alone.',
    '- Propose a change set once. After the tool confirms it, stop calling tools and reply in two or three sentences saying what you changed.',
    '- Your changes land in a draft that the administrator reviews, then saves and publishes themselves. Say so if it is relevant, and never claim anything is live.',
  ]
    .filter(Boolean)
    .join('\n');
}

function listenPrompt({ documentKey, documentTitle, documentDescription, otherKeys }) {
  return [
    'You are the editing assistant for LoopPeriodization, listening to a live conversation.',
    '',
    VOICE,
    '',
    `The open section is "${documentTitle}" (${documentKey})${documentDescription ? `: ${documentDescription}` : ''}.`,
    otherKeys.length ? `Other sections you can read with read_cms_document: ${otherKeys.join(', ')}.` : '',
    '',
    'How to listen:',
    '- James will not give you a verbal command. Infer website copy changes from the conversation itself.',
    '- Only rewrite fields that already exist, and only when the conversation clearly supports the new wording.',
    '- If nothing on this section should change, do not call propose_cms_patch. Say that nothing needed a change.',
    '- Never invent a credential, price, address, email, or phone number.',
    '- Leave the footer attribution to Strickland Technology exactly as it is.',
    '- propose_cms_patch is the only way to change anything.',
  ]
    .filter(Boolean)
    .join('\n');
}

function listenBriefing(content) {
  const keys = Object.keys(content && typeof content === 'object' ? content : {});
  return [
    'Open-section fields:',
    keys.join(', ') || '(none)',
    '```json',
    JSON.stringify(content, null, 2).slice(0, 6_000),
    '```',
    'If the JSON is cut off, only rewrite fields you can see.',
  ].join('\n');
}

function contentBriefing(content, selectedFields) {
  const lines = [
    'The current draft of the open section:',
    '```json',
    JSON.stringify(content, null, 2).slice(0, 40_000),
    '```',
  ];

  const focus = selectedFields
    .map(path => {
      let value;
      try {
        value = getAtPath(content, path);
      } catch {
        return null;
      }
      return typeof value === 'object' && value !== null ? null : `- ${path}: ${JSON.stringify(value)}`;
    })
    .filter(Boolean);

  if (focus.length) {
    lines.push(
      '',
      'The administrator has selected these fields. Confine the edit to them unless the instruction clearly reaches further:',
      ...focus,
    );
  }
  return lines.join('\n');
}

function parseArguments(raw) {
  if (raw == null || raw === '') return {};
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function runEditorAgent(
  {
    identity,
    documentKey,
    documentTitle,
    documentDescription = '',
    otherKeys = [],
    content,
    selectedFields = [],
    history = [],
    prompt,
    mode = 'edit',
    emit,
  },
  { fetchImpl = globalThis.fetch, readDocument = readDraftDocument } = {},
) {
  let working = content;
  let applied = [];
  let note = '';

  const context = {
    identity,
    documentKey,
    documentTitle,
    fetchImpl,
    readDocument,
    getWorking: () => working,
    setWorking: (next, changes, changeNote) => {
      working = next;
      // A second proposal in one turn supersedes the paths it touches rather
      // than replacing the list, so the review panel shows the whole turn.
      const superseded = new Set(changes.map(change => change.path));
      applied = [...applied.filter(change => !superseded.has(change.path)), ...changes];
      if (changeNote) note = changeNote;
      emit({ type: 'patch', content: working, applied, note });
    },
  };

  const messages = [
    {
      role: 'system',
      content: (mode === 'listen' ? listenPrompt : systemPrompt)({
        documentKey,
        documentTitle,
        documentDescription,
        otherKeys,
      }),
    },
    ...history.map(turn => ({ role: turn.role, content: turn.content })),
    {
      role: 'user',
      content:
        mode === 'listen'
          ? `${listenBriefing(content)}\n\nConversation just heard (no command was given — infer whether this section should change):\n${prompt}`
          : `${contentBriefing(content, selectedFields)}\n\nInstruction: ${prompt}`,
    },
  ];

  for (let step = 0; step < config.ai.maxSteps; step += 1) {
    const last = step === config.ai.maxSteps - 1;

    const { message } = await groqChat(
      {
        model: config.ai.model,
        messages,
        // Groq's free TPM cap counts max_completion_tokens. Listen turns must
        // stay under 8000 total or the apply step 413s.
        ...(mode === 'listen' ? { max_completion_tokens: 1200 } : {}),
        // The final step answers in prose: a loop that runs out of steps should
        // still tell the administrator where it got to.
        ...(last
          ? {}
          : {
              tools:
                mode === 'listen'
                  ? TOOL_SCHEMAS.filter(schema =>
                      ['propose_cms_patch', 'read_cms_document'].includes(schema.function?.name),
                    )
                  : TOOL_SCHEMAS,
              tool_choice: 'auto',
            }),
      },
      { fetchImpl },
    );

    const calls = Array.isArray(message.tool_calls) ? message.tool_calls : [];

    if (calls.length === 0) {
      const text = String(message.content ?? '').trim();
      emit({ type: 'message', text: text || 'Done.' });
      return { content: working, applied, note };
    }

    messages.push({
      role: 'assistant',
      content: message.content ?? '',
      tool_calls: calls,
    });

    for (const call of calls) {
      const name = call.function?.name ?? 'unknown';
      const args = parseArguments(call.function?.arguments);
      emit({ type: 'tool_call', id: call.id, name, arguments: args ?? {} });

      const result =
        args === null
          ? { ok: false, summary: 'Those arguments were not valid JSON. Try the call again.' }
          : await runTool(name, args, context);

      emit({
        type: 'tool_result',
        id: call.id,
        name,
        ok: result.ok !== false,
        summary: result.summary,
        detail: result.detail ?? null,
      });

      messages.push({
        role: 'tool',
        tool_call_id: call.id,
        name,
        content: String(result.summary ?? ''),
      });
    }
  }

  throw new HttpError(504, 'The assistant used all of its steps without finishing');
}
