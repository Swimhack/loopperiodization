import dns from 'node:dns/promises';
import net from 'node:net';
import { HttpError } from './errors.mjs';
import { applyEdits, leafEntries } from './patch.mjs';

/**
 * The four tools the editor exposes, and nothing else.
 *
 * Two read the outside world, one reads the site's own draft content, and one
 * proposes a change. None of them writes: `propose_cms_patch` returns a
 * validated diff for a person to accept, so no model output can reach
 * draft_content, let alone published_content, without an administrator acting.
 */

export const TOOL_DEFINITIONS = [
  {
    type: 'function',
    function: {
      name: 'web_search',
      description:
        'Search the live web and get an answer with sources. Use this before writing about ' +
        'anything you are not certain of, such as a person\'s public record, credentials, or ' +
        'competition results.',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'A specific search question, not a keyword soup.',
          },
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
        'Fetch one public http(s) page and read it as plain text. Use this to check a source ' +
        'that web_search surfaced.',
      parameters: {
        type: 'object',
        properties: {
          url: { type: 'string', description: 'An absolute http or https URL.' },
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
        'Read a CMS document as a list of editable field paths and their current values. ' +
        'Call this before proposing a patch so every path you use is real.',
      parameters: {
        type: 'object',
        properties: {
          key: {
            type: 'string',
            description: 'The document key, for example "about" or "services".',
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
        'Propose text changes for an administrator to review. Each edit replaces the text at ' +
        'one existing field path. You cannot add, remove, rename, or reorder fields, and you ' +
        'cannot change a field that is not text. Nothing is saved or published by this tool.',
      parameters: {
        type: 'object',
        properties: {
          document: { type: 'string', description: 'The document key to patch.' },
          summary: {
            type: 'string',
            description: 'One sentence describing the change, written for the site owner.',
          },
          edits: {
            type: 'array',
            description: 'The field edits. Only include fields whose text actually changes.',
            items: {
              type: 'object',
              properties: {
                path: {
                  type: 'string',
                  description: 'An existing dotted field path, for example "paragraphs.0".',
                },
                value: { type: 'string', description: 'The replacement text.' },
              },
              required: ['path', 'value'],
            },
          },
        },
        required: ['document', 'summary', 'edits'],
      },
    },
  },
];

/* ------------------------------------------------------------------ fetch_url */

const BLOCKED_V4 = [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
];

function v4ToInt(address) {
  return address.split('.').reduce((total, part) => total * 256 + Number(part), 0);
}

function isBlockedAddress(address) {
  if (net.isIPv4(address)) {
    const value = v4ToInt(address);
    return BLOCKED_V4.some(([network, bits]) => {
      const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
      return (value & mask) === (v4ToInt(network) & mask);
    });
  }
  if (!net.isIPv6(address)) return true;

  const lower = address.toLowerCase();
  // IPv4-mapped addresses are IPv4 reachability wearing an IPv6 hat.
  const mapped = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isBlockedAddress(mapped[1]);
  if (lower === '::' || lower === '::1') return true;
  const head = Number.parseInt(lower.split(':')[0] || '0', 16);
  if ((head & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
  if ((head & 0xffc0) === 0xfe80) return true; // fe80::/10 link local
  return false;
}

/**
 * The agent can be steered by whatever it reads, so this refuses to become a
 * way of reaching the machine's own network: only http(s), only public
 * addresses, and every redirect hop re-checked rather than trusted.
 */
async function assertPublicUrl(rawUrl, lookupImpl) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new HttpError(400, 'That is not a valid URL');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new HttpError(400, 'Only http and https URLs can be fetched');
  }
  if (url.username || url.password) {
    throw new HttpError(400, 'URLs with embedded credentials are not fetched');
  }

  const host = url.hostname.replace(/^\[|\]$/g, '');
  const addresses = net.isIP(host)
    ? [{ address: host }]
    : await lookupImpl(host, { all: true }).catch(() => {
        throw new HttpError(400, `Could not resolve ${host}`);
      });

  if (addresses.length === 0) throw new HttpError(400, `Could not resolve ${host}`);
  if (addresses.some(entry => isBlockedAddress(entry.address))) {
    throw new HttpError(403, 'That address is not publicly routable and was not fetched');
  }
  return url;
}

const TAG_TEXT = new Map([
  ['&amp;', '&'],
  ['&lt;', '<'],
  ['&gt;', '>'],
  ['&quot;', '"'],
  ['&#39;', "'"],
  ['&apos;', "'"],
  ['&nbsp;', ' '],
  ['&mdash;', '—'],
  ['&ndash;', '–'],
  ['&rsquo;', '’'],
  ['&lsquo;', '‘'],
  ['&hellip;', '…'],
]);

export function htmlToText(html) {
  return String(html)
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|div|section|article|li|h[1-6]|tr|br)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&[a-z]+;|&#39;/gi, entity => TAG_TEXT.get(entity.toLowerCase()) ?? ' ')
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .split('\n')
    .map(line => line.trim())
    .join('\n')
    .trim();
}

export async function fetchUrlAsText(
  rawUrl,
  { maxBytes = 512 * 1024, timeoutMs = 15_000, maxRedirects = 3, fetchImpl = fetch, lookupImpl = dns.lookup } = {},
) {
  let target = await assertPublicUrl(rawUrl, lookupImpl);

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response;
    try {
      response = await fetchImpl(target.toString(), {
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          accept: 'text/html,text/plain;q=0.9,*/*;q=0.5',
          'user-agent': 'LoopPeriodizationEditor/1.0 (+https://loopperiodization.com)',
        },
      });
    } catch (error) {
      if (error?.name === 'AbortError') throw new HttpError(504, 'That page took too long to load');
      throw new HttpError(502, 'That page could not be reached');
    } finally {
      clearTimeout(timer);
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) throw new HttpError(502, 'That page redirected without a destination');
      target = await assertPublicUrl(new URL(location, target).toString(), lookupImpl);
      continue;
    }

    if (!response.ok) {
      throw new HttpError(502, `That page returned ${response.status}`);
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (!/^(?:text\/|application\/(?:json|xhtml\+xml|xml))/i.test(contentType)) {
      throw new HttpError(415, `That URL is ${contentType || 'not text'} and cannot be read as text`);
    }

    const raw = await response.arrayBuffer();
    const body = Buffer.from(raw.byteLength > maxBytes ? raw.slice(0, maxBytes) : raw).toString('utf8');
    return {
      url: target.toString(),
      title: (body.match(/<title[^>]*>([\s\S]{0,200}?)<\/title>/i)?.[1] ?? '').trim(),
      text: /html|xml/i.test(contentType) ? htmlToText(body) : body,
      truncated: raw.byteLength > maxBytes,
    };
  }

  throw new HttpError(502, 'That page redirected too many times');
}

/* -------------------------------------------------------------------- toolkit */

// Deliberately small. Every step resends the whole conversation, and the free
// tier meters tokens per minute, so a verbose tool result costs the turn.
const MAX_TOOL_TEXT = 4_000;

function clip(text, limit = MAX_TOOL_TEXT) {
  const value = String(text ?? '');
  return value.length > limit ? `${value.slice(0, limit)}\n…[truncated]` : value;
}

export function describeDocument(key, title, content) {
  const lines = leafEntries(content).map(([path, value]) =>
    `${path}: ${typeof value === 'string' ? JSON.stringify(clip(value, 1200)) : String(value)}`,
  );
  return clip([`Document "${key}" (${title}). Editable field paths:`, ...lines].join('\n'));
}

/**
 * Binds the tool names the model sees to implementations, so the loop itself
 * stays free of network and database concerns and can be tested with plain
 * stubs.
 *
 * `run` never throws for a tool-level failure: a rejected patch or an
 * unreachable page is returned to the model as an error result so it can correct
 * itself, which is the difference between a loop that recovers and one that
 * dies on a typo.
 */
export function createToolkit({ search, fetchUrl, readDocument, documents }) {
  const byKey = new Map(documents.map(document => [document.key, document]));

  async function dispatch(name, args) {
    switch (name) {
      case 'web_search': {
        const query = String(args.query ?? '').trim();
        if (!query) throw new HttpError(400, 'A search needs a query');
        const found = await search(query.slice(0, 400));
        const sources = found.results
          .slice(0, 5)
          .map((result, index) => `[${index + 1}] ${result.title} — ${result.url}\n${result.snippet.slice(0, 400)}`)
          .join('\n\n');
        return {
          summary: found.results.length
            ? `${found.results.length} source${found.results.length === 1 ? '' : 's'}`
            : 'no sources found',
          text: clip([found.answer, sources && `Sources:\n${sources}`].filter(Boolean).join('\n\n')),
          data: { query, answer: found.answer, results: found.results },
        };
      }

      case 'fetch_url': {
        const page = await fetchUrl(String(args.url ?? '').trim());
        return {
          summary: page.title || page.url,
          text: clip(`${page.url}\n\n${page.text}`),
          data: { url: page.url, title: page.title },
        };
      }

      case 'read_cms_document': {
        const key = String(args.key ?? '').trim();
        const document = byKey.get(key);
        if (!document) {
          throw new HttpError(404, `No document called "${key}". Available: ${[...byKey.keys()].join(', ')}`);
        }
        const content = await readDocument(key);
        return {
          summary: document.title,
          text: describeDocument(key, document.title, content),
          data: { key, title: document.title },
        };
      }

      case 'propose_cms_patch': {
        const key = String(args.document ?? '').trim();
        const document = byKey.get(key);
        if (!document) {
          throw new HttpError(404, `No document called "${key}". Available: ${[...byKey.keys()].join(', ')}`);
        }
        const content = await readDocument(key);
        const { diff } = applyEdits(content, args.edits);
        const summary = String(args.summary ?? '').trim().slice(0, 300) || `Updated ${document.title}`;
        return {
          summary: `${diff.length} field${diff.length === 1 ? '' : 's'}`,
          text:
            `Patch accepted and shown to the administrator for review. It is not saved.\n` +
            diff.map(edit => `${edit.path}: ${JSON.stringify(clip(edit.after, 400))}`).join('\n'),
          data: { documentKey: key, documentTitle: document.title, summary, edits: diff },
          patch: { documentKey: key, documentTitle: document.title, summary, edits: diff },
        };
      }

      default:
        throw new HttpError(400, `Unknown tool "${name}"`);
    }
  }

  return {
    definitions: TOOL_DEFINITIONS,
    async run(name, args) {
      try {
        const result = await dispatch(name, args ?? {});
        return { ok: true, ...result };
      } catch (error) {
        const message = error instanceof HttpError ? error.message : 'That tool call failed';
        return { ok: false, summary: 'failed', text: `Error: ${message}`, error: message };
      }
    },
  };
}
