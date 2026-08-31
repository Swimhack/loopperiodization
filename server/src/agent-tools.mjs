import { config } from './config.mjs';
import { FetchUrlError, fetchUrlAsText } from './fetch-url.mjs';
import { groqChat } from './groq.mjs';
import { PatchError, applyChanges } from './patch.mjs';

/**
 * The four tools the editor agent can call, and nothing else.
 *
 * Each one returns `{ summary, detail }`. The summary is what the model reads
 * back and what the administrator sees on the tool chip; the detail is the
 * payload the interface can expand. A tool that fails returns an explanation
 * instead of throwing, because a dead end is something the model should be able
 * to recover from rather than a reason to abandon the whole turn.
 */

export const TOOL_NAMES = ['web_search', 'fetch_url', 'read_cms_document', 'propose_cms_patch'];

export const TOOL_SCHEMAS = [
  {
    type: 'function',
    function: {
      name: 'web_search',
      description:
        'Search the live web. Use this to check a fact, a date, a competition result, or how something is currently described before writing it into the site.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'What to search for, in plain words.' },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'fetch_url',
      description:
        'Read one public web page and return its text. Use it after web_search when a result looks worth reading in full.',
      parameters: {
        type: 'object',
        properties: {
          url: { type: 'string', description: 'An http or https address.' },
        },
        required: ['url'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'read_cms_document',
      description:
        'Read the current draft of another section of the site, so wording stays consistent with the rest of it.',
      parameters: {
        type: 'object',
        properties: {
          key: {
            type: 'string',
            description: 'The section key, for example site, about, mission, values, services, schedule, contact, footer.',
          },
        },
        required: ['key'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'propose_cms_patch',
      description:
        'Propose new text for fields in the section that is open. This is the only way to change anything. It writes to the draft the administrator is reviewing, never to the live site.',
      parameters: {
        type: 'object',
        properties: {
          changes: {
            type: 'array',
            description: 'One entry per field being rewritten.',
            items: {
              type: 'object',
              properties: {
                path: {
                  type: 'string',
                  description: 'Dotted path to an existing field, for example heading or cards.0.body.',
                },
                value: {
                  description: 'The replacement value. Same type as the current one: text stays text.',
                },
              },
              required: ['path', 'value'],
            },
          },
          note: { type: 'string', description: 'One short line telling the administrator what changed and why.' },
        },
        required: ['changes'],
      },
    },
  },
];

function truncate(text, limit) {
  const value = String(text ?? '');
  return value.length > limit ? `${value.slice(0, limit)}…` : value;
}

/**
 * Compound Mini runs Groq's built-in web search on their side, so the search
 * tool is a second model call rather than a second API subscription. The
 * request is pinned to search alone: this tool must not become a way to run
 * code on the box.
 */
async function webSearch({ query }, { fetchImpl }) {
  const text = typeof query === 'string' ? query.trim() : '';
  if (!text) return { ok: false, summary: 'web_search needs a query' };

  const { message } = await groqChat(
    {
      model: config.ai.searchModel,
      messages: [
        {
          role: 'system',
          content:
            'Search the web and answer in at most 120 words. State only what the sources say. If they do not answer the question, say so.',
        },
        { role: 'user', content: truncate(text, 500) },
      ],
      compound_custom: { tools: { enabled_tools: ['web_search'] } },
    },
    { fetchImpl },
  );

  const results = [];
  for (const tool of message.executed_tools ?? []) {
    const found = tool?.search_results?.results ?? tool?.search_results ?? [];
    for (const result of Array.isArray(found) ? found : []) {
      if (result?.url) {
        results.push({
          title: truncate(result.title ?? result.url, 160),
          url: String(result.url),
          snippet: truncate(result.content ?? '', 300),
        });
      }
    }
  }

  const answer = truncate(message.content ?? '', 1200);
  const sources = results.slice(0, 6);
  return {
    ok: true,
    summary: sources.length
      ? `${answer}\n\nSources:\n${sources.map(source => `- ${source.title} (${source.url})`).join('\n')}`
      : answer || 'The search returned nothing usable.',
    detail: { query: text, answer, results: sources },
  };
}

async function fetchUrl({ url }, { fetchImpl }) {
  try {
    const page = await fetchUrlAsText(url, { fetchImpl });
    return {
      ok: true,
      summary: `${page.title ? `${page.title}\n\n` : ''}${page.text}${page.truncated ? '\n\n[truncated]' : ''}`,
      detail: page,
    };
  } catch (error) {
    if (error instanceof FetchUrlError) return { ok: false, summary: error.message };
    throw error;
  }
}

async function readCmsDocument({ key }, { identity, readDocument }) {
  try {
    const document = await readDocument(identity, String(key ?? '').trim());
    return {
      ok: true,
      summary: `${document.title} (${document.key}):\n${truncate(JSON.stringify(document.draft_content, null, 2), 6000)}`,
      detail: { key: document.key, title: document.title, content: document.draft_content },
    };
  } catch {
    return { ok: false, summary: `There is no section called "${key}".` };
  }
}

function proposeCmsPatch({ changes, note }, context) {
  try {
    const { content, applied } = applyChanges(context.getWorking(), changes);
    context.setWorking(content, applied, typeof note === 'string' ? truncate(note, 300) : '');
    return {
      ok: true,
      summary: `Proposed ${applied.length} change${applied.length === 1 ? '' : 's'} to the ${context.documentTitle} draft, waiting for the administrator to review:\n${applied
        .map(change => `- ${change.path}`)
        .join('\n')}\nDo not propose these again. Tell the administrator what you changed.`,
      detail: { applied, note: note ?? '' },
    };
  } catch (error) {
    if (error instanceof PatchError) {
      return {
        ok: false,
        summary: `${error.message} The open section is "${context.documentKey}". Only fields that already exist in it can be rewritten, and only with a value of the same type.`,
      };
    }
    throw error;
  }
}

const HANDLERS = {
  web_search: webSearch,
  fetch_url: fetchUrl,
  read_cms_document: readCmsDocument,
  propose_cms_patch: proposeCmsPatch,
};

export async function runTool(name, args, context) {
  const handler = HANDLERS[name];
  if (!handler) return { ok: false, summary: `There is no tool called "${name}".` };
  return handler(args ?? {}, context);
}
