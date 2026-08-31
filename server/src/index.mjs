import http from 'node:http';
import { stat } from 'node:fs/promises';
import { config } from './config.mjs';
import { closePool, pool } from './db.mjs';
import {
  HttpError,
  RateLimiter,
  assertSameOrigin,
  clearedSessionCookie,
  clientIp,
  parseCookies,
  readBuffer,
  readJson,
  sendJson,
  sessionCookie,
  sseSend,
  sseStart,
} from './http.mjs';
import { isCmsAdmin, login, logout, purgeExpiredSessions, resolveSession } from './auth.mjs';
import {
  assertDocumentKey,
  contentFilePath,
  listDocuments,
  listRevisions,
  publishDocument,
  recordContactSubmission,
  restoreRevision,
  saveDraft,
} from './cms.mjs';
import { storeImage } from './media.mjs';
import { editContent } from './ai.mjs';
import { runAgent } from './agent.mjs';
import { createGroqClient } from './groq.mjs';
import { TOOL_DEFINITIONS, createToolkit, fetchUrlAsText } from './tools.mjs';
import { sameShape } from './shape.mjs';

const loginLimiter = new RateLimiter(10, 15 * 60_000);
const contactLimiter = new RateLimiter(5, 10 * 60_000);
const aiLimiter = new RateLimiter(30, 60 * 60_000);
const agentLimiter = new RateLimiter(40, 60 * 60_000);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function currentIdentity(req) {
  const token = parseCookies(req.headers.cookie).get(config.session.cookieName);
  return token ? resolveSession(token) : null;
}

async function requireAdmin(req) {
  const identity = await currentIdentity(req);
  if (!identity) throw new HttpError(401, 'Sign in required');
  if (!(await isCmsAdmin(identity))) {
    throw new HttpError(403, 'This account is not a CMS administrator');
  }
  return identity;
}

function string(value, { min = 1, max, field }) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (text.length < min || text.length > max) {
    throw new HttpError(400, `${field} must be between ${min} and ${max} characters`);
  }
  return text;
}

/**
 * Prior turns are replayed as plain text only. Tool transcripts are deliberately
 * not resent: they are large, they are already reflected in the content, and the
 * browser is not a trustworthy source of what a tool previously returned.
 */
function agentHistory(value) {
  if (!Array.isArray(value)) return [];
  return value
    .slice(-8)
    .filter(entry => entry && (entry.role === 'user' || entry.role === 'assistant'))
    .map(entry => ({ role: entry.role, content: String(entry.content ?? '').slice(0, 2000) }))
    .filter(entry => entry.content.length > 0);
}

/**
 * The browser sends the draft it is actually showing, which may contain unsaved
 * edits, so the model reasons about what the administrator sees. It is accepted
 * only if it still has the shape of the stored draft, so a client cannot use
 * this to put an arbitrary structure into the model's context or into a patch
 * validated against it.
 */
function workingDraft(stored, submitted) {
  if (submitted === undefined) return stored;
  if (!submitted || typeof submitted !== 'object' || Array.isArray(submitted)) {
    throw new HttpError(400, 'The working draft must be a JSON object');
  }
  if (!sameShape(stored, submitted)) {
    throw new HttpError(409, 'The editor is out of date with the saved draft. Reload and try again.');
  }
  return submitted;
}

const routes = [
  {
    method: 'GET',
    pattern: /^\/api\/health$/,
    handler: async (req, res) => {
      await pool.query('select 1');
      sendJson(res, 200, { status: 'ok' });
    },
  },

  {
    method: 'POST',
    pattern: /^\/api\/auth\/login$/,
    handler: async (req, res) => {
      loginLimiter.check(clientIp(req) ?? 'unknown');
      const body = await readJson(req);
      const session = await login({
        email: body.email,
        password: body.password,
        userAgent: req.headers['user-agent'],
        ip: clientIp(req),
      });
      // Unknown address, wrong password, and locked account are deliberately
      // indistinguishable from the outside.
      if (!session) throw new HttpError(401, 'Incorrect email or password');

      res.setHeader('Set-Cookie', sessionCookie(session.token, session.maxAge));
      const identity = await resolveSession(session.token);
      sendJson(res, 200, {
        email: identity?.email ?? null,
        isAdmin: identity ? await isCmsAdmin(identity) : false,
      });
    },
  },

  {
    method: 'POST',
    pattern: /^\/api\/auth\/logout$/,
    handler: async (req, res) => {
      const token = parseCookies(req.headers.cookie).get(config.session.cookieName);
      await logout(token);
      res.setHeader('Set-Cookie', clearedSessionCookie());
      sendJson(res, 200, { signedOut: true });
    },
  },

  {
    method: 'GET',
    pattern: /^\/api\/auth\/me$/,
    handler: async (req, res) => {
      const identity = await currentIdentity(req);
      if (!identity) {
        sendJson(res, 200, { email: null, isAdmin: false });
        return;
      }
      sendJson(res, 200, { email: identity.email, isAdmin: await isCmsAdmin(identity) });
    },
  },

  {
    method: 'GET',
    pattern: /^\/api\/cms\/documents$/,
    handler: async (req, res) => {
      const identity = await requireAdmin(req);
      sendJson(res, 200, { documents: await listDocuments(identity) });
    },
  },

  {
    method: 'PATCH',
    pattern: /^\/api\/cms\/documents\/([^/]+)\/draft$/,
    handler: async (req, res, [key]) => {
      const identity = await requireAdmin(req);
      const documentKey = assertDocumentKey(decodeURIComponent(key));
      const body = await readJson(req);
      sendJson(res, 200, { document: await saveDraft(identity, documentKey, body.content) });
    },
  },

  {
    method: 'POST',
    pattern: /^\/api\/cms\/documents\/([^/]+)\/publish$/,
    handler: async (req, res, [key]) => {
      const identity = await requireAdmin(req);
      const documentKey = assertDocumentKey(decodeURIComponent(key));
      const body = await readJson(req);
      const note = typeof body.note === 'string' ? body.note.slice(0, 500) : undefined;
      sendJson(res, 200, { document: await publishDocument(identity, documentKey, note) });
    },
  },

  {
    method: 'GET',
    pattern: /^\/api\/cms\/documents\/([^/]+)\/revisions$/,
    handler: async (req, res, [key]) => {
      const identity = await requireAdmin(req);
      const documentKey = assertDocumentKey(decodeURIComponent(key));
      sendJson(res, 200, { revisions: await listRevisions(identity, documentKey) });
    },
  },

  {
    method: 'POST',
    pattern: /^\/api\/cms\/revisions\/([^/]+)\/restore$/,
    handler: async (req, res, [id]) => {
      const identity = await requireAdmin(req);
      const revisionId = decodeURIComponent(id);
      if (!UUID.test(revisionId)) throw new HttpError(400, 'Invalid revision id');
      sendJson(res, 200, { document: await restoreRevision(identity, revisionId) });
    },
  },

  {
    method: 'POST',
    pattern: /^\/api\/cms\/media$/,
    handler: async (req, res) => {
      const identity = await requireAdmin(req);
      const url = new URL(req.url, config.siteOrigin);
      const documentKey = assertDocumentKey(url.searchParams.get('document') ?? '');
      const buffer = await readBuffer(req, config.media.maxBytes + 1024);
      const stored = await storeImage({
        documentKey,
        declaredType: req.headers['content-type'],
        buffer,
      });
      sendJson(res, 201, stored);
    },
  },

  {
    method: 'POST',
    pattern: /^\/api\/cms\/chat$/,
    handler: async (req, res) => {
      const identity = await requireAdmin(req);
      aiLimiter.check(identity.email);
      const body = await readJson(req);

      const apiKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
      if (!apiKey) throw new HttpError(400, 'An Anthropic API key is required');
      if (!body.content || typeof body.content !== 'object' || Array.isArray(body.content)) {
        throw new HttpError(400, 'Content must be a JSON object');
      }

      const edited = await editContent({
        apiKey,
        documentTitle: string(body.documentTitle ?? 'Document', { max: 120, field: 'Document title' }),
        selectedField: typeof body.selectedField === 'string' ? body.selectedField.slice(0, 200) : '',
        content: body.content,
        prompt: string(body.prompt, { max: 4000, field: 'Prompt' }),
      });

      sendJson(res, 200, { content: edited });
    },
  },

  {
    method: 'GET',
    pattern: /^\/api\/cms\/ai\/status$/,
    handler: async (req, res) => {
      await requireAdmin(req);
      const { groq } = config.ai;
      sendJson(res, 200, {
        available: Boolean(groq.apiKey),
        model: groq.apiKey ? groq.model : null,
        searchModel: groq.apiKey ? groq.searchModel : null,
        maxSteps: groq.maxSteps,
        tools: TOOL_DEFINITIONS.map(tool => tool.function.name),
      });
    },
  },

  {
    method: 'POST',
    pattern: /^\/api\/cms\/agent$/,
    handler: async (req, res) => {
      const identity = await requireAdmin(req);
      agentLimiter.check(identity.email);

      const { groq: groqConfig } = config.ai;
      if (!groqConfig.apiKey) {
        throw new HttpError(503, 'Server-side AI is not configured. Set GROQ_API_KEY and restart the API.');
      }

      const body = await readJson(req);
      const prompt = string(body.prompt, { max: 4000, field: 'Prompt' });
      const documentKey = assertDocumentKey(String(body.documentKey ?? ''));
      const selectedField = typeof body.selectedField === 'string' ? body.selectedField.slice(0, 200) : '';

      const documents = await listDocuments(identity);
      const target = documents.find(document => document.key === documentKey);
      if (!target) throw new HttpError(404, 'Unknown CMS document');

      const drafts = new Map(documents.map(document => [document.key, document.draft_content]));
      drafts.set(documentKey, workingDraft(target.draft_content, body.draft));

      const groq = createGroqClient({
        apiKey: groqConfig.apiKey,
        baseUrl: groqConfig.baseUrl,
        timeoutMs: groqConfig.timeoutMs,
      });

      const toolkit = createToolkit({
        documents: documents.map(({ key, title, description }) => ({ key, title, description })),
        readDocument: async key => drafts.get(key),
        search: query =>
          groq.search({
            model: groqConfig.searchModel,
            query,
            maxTokens: groqConfig.maxTokens,
          }),
        fetchUrl: url =>
          fetchUrlAsText(url, {
            maxBytes: config.fetch.maxBytes,
            timeoutMs: config.fetch.timeoutMs,
          }),
      });

      const aborter = new AbortController();
      req.on('close', () => aborter.abort());

      sseStart(res);
      try {
        for await (const event of runAgent({
          groq,
          toolkit,
          model: groqConfig.model,
          maxTokens: groqConfig.maxTokens,
          maxSteps: groqConfig.maxSteps,
          documentKey,
          documentTitle: target.title,
          selectedField,
          documents: documents.map(({ key, title }) => ({ key, title })),
          history: agentHistory(body.history),
          prompt,
          signal: aborter.signal,
        })) {
          if (res.writableEnded) break;
          sseSend(res, event);
        }
      } catch (error) {
        if (!(error instanceof HttpError)) console.error('[api] agent failed', error);
        sseSend(res, {
          type: 'error',
          message: error instanceof HttpError ? error.message : 'The assistant stopped unexpectedly',
        });
      }
      res.end();
    },
  },

  {
    method: 'POST',
    pattern: /^\/api\/contact$/,
    handler: async (req, res) => {
      contactLimiter.check(clientIp(req) ?? 'unknown');
      const body = await readJson(req, 16 * 1024);

      const name = string(body.name, { max: 100, field: 'Name' });
      const email = string(body.email, { min: 3, max: 255, field: 'Email' });
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        throw new HttpError(400, 'Please provide a valid email address');
      }
      const message = string(body.message, { max: 2000, field: 'Message' });
      const goal = typeof body.goal === 'string' ? body.goal.trim().slice(0, 200) : '';

      await recordContactSubmission({ name, email, goal, message });
      sendJson(res, 201, { received: true });
    },
  },
];

const server = http.createServer(async (req, res) => {
  const started = Date.now();
  let status = 500;
  try {
    assertSameOrigin(req);

    const pathname = new URL(req.url, config.siteOrigin).pathname;
    const route = routes.find(
      candidate => candidate.method === req.method && candidate.pattern.test(pathname),
    );

    if (!route) {
      const pathExists = routes.some(candidate => candidate.pattern.test(pathname));
      throw new HttpError(pathExists ? 405 : 404, pathExists ? 'Method not allowed' : 'Not found');
    }

    const params = route.pattern.exec(pathname).slice(1);
    await route.handler(req, res, params);
    status = res.statusCode;
  } catch (error) {
    status = error instanceof HttpError ? error.status : 500;
    if (!(error instanceof HttpError)) {
      console.error('[api] unhandled error', error);
    }
    if (!res.headersSent) {
      sendJson(res, status, {
        error: error instanceof HttpError ? error.message : 'Something went wrong',
      });
    } else {
      res.end();
    }
  } finally {
    console.log(`${req.method} ${req.url} ${status} ${Date.now() - started}ms`);
  }
});

server.headersTimeout = 30_000;
server.requestTimeout = 120_000;
server.maxHeadersCount = 64;

const maintenance = setInterval(() => {
  loginLimiter.sweep();
  contactLimiter.sweep();
  aiLimiter.sweep();
  agentLimiter.sweep();
  purgeExpiredSessions().catch(error => console.error('[api] session purge failed', error.message));
}, 60 * 60_000);
maintenance.unref();

server.listen(config.port, config.host, async () => {
  console.log(`[api] listening on http://${config.host}:${config.port}`);
  console.log(`[api] database ${config.database.user}@${config.database.database}, site root ${config.siteRoot}`);
  console.log(
    config.ai.groq.apiKey
      ? `[api] editor AI enabled: ${config.ai.groq.model} with web search via ${config.ai.groq.searchModel}`
      : '[api] editor AI disabled — set GROQ_API_KEY to enable /edit chat, tools, and web search',
  );

  // The content file is only ever written under an administrator identity, so
  // startup reports on it rather than regenerating it. Until it exists the
  // public site renders its checked-in defaults, which is the intended
  // fallback rather than an outage.
  try {
    await stat(contentFilePath());
    console.log(`[api] content file present at ${contentFilePath()}`);
  } catch {
    console.warn(
      `[api] no content file at ${contentFilePath()} — the site is serving built-in defaults. ` +
        'Publish once, or run scripts/generate-content.mjs, to create it.',
    );
  }
});

async function shutdown(signal) {
  console.log(`[api] ${signal} received, shutting down`);
  clearInterval(maintenance);
  server.close();
  await closePool().catch(() => {});
  process.exit(0);
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));

export { server };
