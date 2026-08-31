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

  ai: {
    /**
     * The editor's own inference. The key lives here, on the server, so an
     * administrator never has to hold a provider credential in their browser.
     * Absent GROQ_API_KEY the agent is reported unavailable and the editor says
     * so; it does not silently fall back to asking for a key.
     *
     * Two models, because they do different jobs: the tool loop needs function
     * calling, and web search is answered by a Groq system that runs the search
     * server-side, so no separate search provider credential is needed.
     */
    groq: {
      apiKey: process.env.GROQ_API_KEY || '',
      baseUrl: process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1',
      model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
      searchModel: process.env.GROQ_SEARCH_MODEL || 'groq/compound-mini',
      maxTokens: integer('GROQ_MAX_TOKENS', 4000),
      timeoutMs: integer('GROQ_TIMEOUT_MS', 60_000),
      // The free tier is metered per minute, so a runaway loop is a real cost.
      maxSteps: integer('GROQ_MAX_STEPS', 6),
    },

    // Optional upgrade only. The administrator supplies this key per request;
    // it is never read from the environment and never stored.
    anthropic: {
      model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5-20250929',
      maxTokens: integer('ANTHROPIC_MAX_TOKENS', 8000),
      timeoutMs: integer('ANTHROPIC_TIMEOUT_MS', 90_000),
    },
  },

  // Outbound fetch_url budget for the agent.
  fetch: {
    maxBytes: integer('AGENT_FETCH_MAX_BYTES', 512 * 1024),
    timeoutMs: integer('AGENT_FETCH_TIMEOUT_MS', 15_000),
  },

  // Requests carry the visitor address in X-Forwarded-For because nginx is in
  // front. Only trust it when that is actually the case.
  trustProxy: process.env.TRUST_PROXY !== '0',
};

export const MAX_JSON_BYTES = integer('MAX_JSON_BYTES', 512 * 1024);
