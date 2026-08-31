import dns from 'node:dns/promises';
import net from 'node:net';
import { config } from './config.mjs';

/**
 * The reader behind the fetch_url tool.
 *
 * A model chooses the address, so this is a server-side request to an
 * attacker-influenced URL: it has to be treated as hostile. Every hop is
 * resolved and checked against the private address ranges before it is made,
 * redirects are followed by hand so a public host cannot bounce the request to
 * a metadata endpoint, and the response is capped and reduced to text.
 */

export class FetchUrlError extends Error {}

function isBlockedAddress(address) {
  if (net.isIPv4(address)) {
    const [a, b] = address.split('.').map(Number);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local, including cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // carrier-grade NAT
    if (a >= 224) return true; // multicast and reserved
    return false;
  }

  const value = address.toLowerCase().split('%')[0];
  if (value === '::' || value === '::1') return true;
  if (value.startsWith('fe80') || value.startsWith('fc') || value.startsWith('fd')) return true;
  if (value.startsWith('::ffff:')) return isBlockedAddress(value.slice('::ffff:'.length));
  return false;
}

async function assertPublicHost(hostname) {
  const literal = hostname.replace(/^\[|\]$/g, '');
  if (net.isIP(literal)) {
    if (isBlockedAddress(literal)) throw new FetchUrlError('That address is not reachable from here');
    return;
  }

  let records;
  try {
    records = await dns.lookup(hostname, { all: true });
  } catch {
    throw new FetchUrlError(`Could not resolve ${hostname}`);
  }
  if (records.length === 0) throw new FetchUrlError(`Could not resolve ${hostname}`);
  if (records.some(record => isBlockedAddress(record.address))) {
    throw new FetchUrlError('That address is not reachable from here');
  }
}

function parsePublicUrl(raw) {
  let url;
  try {
    url = new URL(String(raw));
  } catch {
    throw new FetchUrlError('That is not a valid URL');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new FetchUrlError('Only http and https addresses can be read');
  }
  return url;
}

/** Reduces a page to the readable prose a model can actually use. */
export function htmlToText(html) {
  return String(html)
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|div|section|article|li|h[1-6]|tr|br)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/\n\s*\n\s*\n+/g, '\n\n')
    .trim();
}

function titleOf(html) {
  return htmlToText(String(html).match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').slice(0, 200);
}

export async function fetchUrlAsText(rawUrl, { fetchImpl = globalThis.fetch, maxChars = 6000 } = {}) {
  let url = parsePublicUrl(rawUrl);

  for (let hop = 0; hop <= config.ai.fetch.maxRedirects; hop += 1) {
    await assertPublicHost(url.hostname);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.ai.fetch.timeoutMs);

    let response;
    try {
      response = await fetchImpl(url.toString(), {
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,application/json;q=0.8',
          'user-agent': 'LoopPeriodizationEditor/1.0 (+https://loopperiodization.com)',
        },
      });
    } catch (error) {
      if (error?.name === 'AbortError') throw new FetchUrlError(`${url.hostname} took too long to respond`);
      throw new FetchUrlError(`Could not reach ${url.hostname}`);
    } finally {
      clearTimeout(timer);
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers?.get?.('location');
      if (!location) throw new FetchUrlError(`${url.hostname} redirected without a destination`);
      url = parsePublicUrl(new URL(location, url).toString());
      continue;
    }

    if (!response.ok) throw new FetchUrlError(`${url.hostname} returned ${response.status}`);

    const contentType = response.headers?.get?.('content-type') ?? '';
    if (!/^(?:text\/|application\/(?:json|xhtml\+xml|xml))/i.test(contentType) && contentType) {
      throw new FetchUrlError(`${url.hostname} returned ${contentType.split(';')[0]}, which cannot be read as text`);
    }

    const body = await readCapped(response);
    const isHtml = /html|xml/i.test(contentType);
    const text = isHtml ? htmlToText(body) : body.trim();

    return {
      url: url.toString(),
      title: isHtml ? titleOf(body) : '',
      truncated: text.length > maxChars,
      text: text.slice(0, maxChars),
    };
  }

  throw new FetchUrlError('Too many redirects');
}

async function readCapped(response) {
  const limit = config.ai.fetch.maxBytes;

  if (!response.body?.getReader) {
    const text = await response.text();
    return text.slice(0, limit);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let out = '';
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    out += decoder.decode(value, { stream: true });
    if (total >= limit) {
      await reader.cancel().catch(() => {});
      break;
    }
  }
  return out;
}
