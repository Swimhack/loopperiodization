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
import { runEditorAgent } from './agent.mjs';
import { TOOL_NAMES } from './agent-tools.mjs';
import { aiConfigured } from './groq.mjs';
import { ingestVoicePayload, publicVoiceView, voiceAuthorized } from './voice.mjs';

const loginLimiter = new RateLimiter(10, 15 * 60_000);
const contactLimiter = new RateLimiter(5, 10 * 60_000);
const aiLimiter = new RateLimiter(30, 60 * 60_000);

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
    method: 'GET',
    pattern: /^\/api\/cms\/agent$/,
    handler: async (req, res) => {
      await requireAdmin(req);
      // The interface names the tools before the first prompt, so it asks the
      // server which ones exist rather than hard-coding a list that can drift.
      sendJson(res, 200, { configured: aiConfigured(), tools: TOOL_NAMES });
    },
  },

  /**
   * The AI editor. Inference runs here, against the server's own Groq key, so
   * no key ever reaches a browser and an administrator does not need one.
   *
   * The response is a stream of newline-delimited JSON events rather than one
   * document: a turn can take several model round trips and the point of the
   * interface is that the administrator watches the tool calls happen. Anything
   * that can be rejected — authentication, rate limit, a malformed body — is
   * rejected before the stream opens, so a failure there is still an ordinary
   * JSON error response.
   */
  {
    method: 'POST',
    pattern: /^\/api\/cms\/agent$/,
    handler: async (req, res) => {
      const identity = await requireAdmin(req);
      if (!aiConfigured()) {
        throw new HttpError(503, 'AI editing is not configured on this server');
      }
      aiLimiter.check(identity.email);

      const body = await readJson(req);
      const documentKey = assertDocumentKey(String(body.documentKey ?? ''));
      if (!body.content || typeof body.content !== 'object' || Array.isArray(body.content)) {
        throw new HttpError(400, 'Content must be a JSON object');
      }
      const prompt = string(body.prompt, { max: 4000, field: 'Prompt' });

      const selectedFields = Array.isArray(body.selectedFields)
        ? body.selectedFields.filter(field => typeof field === 'string').slice(0, 20).map(field => field.slice(0, 300))
        : [];

      const history = Array.isArray(body.history)
        ? body.history
            .filter(turn => turn && (turn.role === 'user' || turn.role === 'assistant') && typeof turn.content === 'string')
            .slice(-8)
            .map(turn => ({ role: turn.role, content: turn.content.slice(0, 4000) }))
        : [];

      const documents = await listDocuments(identity);
      const document = documents.find(candidate => candidate.key === documentKey);
      if (!document) throw new HttpError(404, 'Unknown CMS document');

      res.writeHead(200, {
        'Content-Type': 'application/x-ndjson; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        // nginx buffers proxied responses by default, which would hold every
        // event until the turn finished.
        'X-Accel-Buffering': 'no',
      });

      const emit = event => {
        if (!res.writableEnded) res.write(`${JSON.stringify(event)}\n`);
      };

      try {
        await runEditorAgent({
          identity,
          documentKey,
          documentTitle: document.title,
          documentDescription: document.description,
          otherKeys: documents.map(candidate => candidate.key).filter(key => key !== documentKey),
          content: body.content,
          selectedFields,
          history,
          prompt,
          emit,
        });
        emit({ type: 'done' });
      } catch (error) {
        if (!(error instanceof HttpError)) console.error('[api] agent failure', error);
        emit({
          type: 'error',
          message: error instanceof HttpError ? error.message : 'The assistant could not finish that request',
        });
      } finally {
        res.end();
      }
    },
  },

  {
    method: 'GET',
    pattern: /^\/api\/cms\/voice$/,
    handler: async (req, res) => {
      await requireAdmin(req);
      sendJson(res, 200, publicVoiceView());
    },
  },

  {
    method: 'GET',
    pattern: /^\/api\/voice$/,
    handler: async (req, res) => {
      if (!voiceAuthorized(req)) throw new HttpError(401, 'Unauthorized');
      sendJson(res, 200, publicVoiceView());
    },
  },

  {
    method: 'POST',
    pattern: /^\/api\/voice$/,
    handler: async (req, res) => {
      if (!voiceAuthorized(req)) throw new HttpError(401, 'Unauthorized');
      const body = await readJson(req);
      sendJson(res, 200, await ingestVoicePayload(body));
    },
  },

  {
    method: 'POST',
    pattern: /^\/api\/voice-llm\/chat\/completions$/,
    handler: async (req, res) => {
      await readJson(req).catch(() => ({}));
      sendJson(res, 200, {
        id: 'lp-mute',
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model: 'lp-mute',
        choices: [
          {
            index: 0,
            message: { role: 'assistant', content: '' },
            finish_reason: 'stop',
          },
        ],
      });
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
    const pathname = new URL(req.url, config.siteOrigin).pathname;
    if (!pathname.startsWith('/api/voice')) assertSameOrigin(req);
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
  purgeExpiredSessions().catch(error => console.error('[api] session purge failed', error.message));
}, 60 * 60_000);
maintenance.unref();

server.listen(config.port, config.host, async () => {
  console.log(`[api] listening on http://${config.host}:${config.port}`);
  console.log(`[api] database ${config.database.user}@${config.database.database}, site root ${config.siteRoot}`);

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
