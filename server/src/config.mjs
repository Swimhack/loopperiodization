function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable ${name}`);
  return value;
}

function integer(name, fallback) {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number.parseInt(raw, 10);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`Environment variable ${name} must be a positive integer`);
  }
  return value;
}

export const config = {
  port: integer('PORT', 3106),
  host: process.env.HOST || '127.0.0.1',

  database: {
    host: process.env.PGHOST || '127.0.0.1',
    port: integer('PGPORT', 5432),
    database: process.env.PGDATABASE || 'loopperiodization',
    user: process.env.PGUSER || 'lp_app',
    password: required('PGPASSWORD'),
    max: integer('PG_POOL_MAX', 10),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  },

  // Where releases, media, and the generated content file live.
  siteRoot: process.env.SITE_ROOT || '/var/www/sites/loopperiodization.com',

  // Used for the Origin check on state-changing requests.
  siteOrigin: process.env.SITE_ORIGIN || 'https://loopperiodization.com',

  session: {
    cookieName: process.env.SESSION_COOKIE_NAME || 'lp_session',
    idleMinutes: integer('SESSION_IDLE_MINUTES', 60),
    absoluteHours: integer('SESSION_ABSOLUTE_HOURS', 12),
    // Set to 0 only for local http development.
    secureCookie: process.env.SESSION_INSECURE_COOKIE !== '1',
  },

  login: {
    maxAttempts: integer('LOGIN_MAX_ATTEMPTS', 5),
    lockoutMinutes: integer('LOGIN_LOCKOUT_MINUTES', 15),
  },

  media: {
    maxBytes: integer('MEDIA_MAX_BYTES', 10 * 1024 * 1024),
    allowedTypes: new Map([
      ['image/jpeg', 'jpg'],
      ['image/png', 'png'],
      ['image/webp', 'webp'],
      ['image/gif', 'gif'],
    ]),
  },

  // Groq's free tier covers both the tool-calling model and the built-in web
  // search, so the editor needs one server-side key and the browser needs none.
  ai: {
    apiKey: process.env.GROQ_API_KEY || '',
    baseUrl: process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1',

    // Orchestrates the loop. Supports custom function tools.
    model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',

    // Backs the web_search tool. Compound Mini runs Groq's built-in search
    // server side, which is why web_search needs no second provider or key.
    searchModel: process.env.GROQ_SEARCH_MODEL || 'groq/compound-mini',

    maxTokens: integer('GROQ_MAX_TOKENS', 8000),
    timeoutMs: integer('GROQ_TIMEOUT_MS', 60_000),

    // A hard ceiling on model round trips, so one prompt cannot bill or block
    // the box indefinitely.
    maxSteps: integer('GROQ_MAX_STEPS', 8),

    fetch: {
      maxBytes: integer('AI_FETCH_MAX_BYTES', 512 * 1024),
      timeoutMs: integer('AI_FETCH_TIMEOUT_MS', 15_000),
      maxRedirects: integer('AI_FETCH_MAX_REDIRECTS', 3),
    },
  },

  // Requests carry the visitor address in X-Forwarded-For because nginx is in
  // front. Only trust it when that is actually the case.
  trustProxy: process.env.TRUST_PROXY !== '0',

  // Silent listen line. The assistant never speaks. Transcripts hit /api/voice.
  // Phone display is operator-only — never put it on the public chrome.
  voice: {
    secret: process.env.LP_VOICE_WEBHOOK_SECRET || '',
    phoneDisplay: process.env.LP_VOICE_PHONE_DISPLAY || '',
    debounceMs: integer('LP_VOICE_DEBOUNCE_MS', 8_000),
    actorUserId: process.env.LP_VOICE_ACTOR_USER_ID || '',
    actorEmail: (process.env.LP_VOICE_ACTOR_EMAIL || '').trim().toLowerCase(),
  },
};

export const MAX_JSON_BYTES = integer('MAX_JSON_BYTES', 512 * 1024);
