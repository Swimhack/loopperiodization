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
    model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5-20250929',
    maxTokens: integer('ANTHROPIC_MAX_TOKENS', 8000),
    timeoutMs: integer('ANTHROPIC_TIMEOUT_MS', 90_000),
  },

  // Requests carry the visitor address in X-Forwarded-For because nginx is in
  // front. Only trust it when that is actually the case.
  trustProxy: process.env.TRUST_PROXY !== '0',
};

export const MAX_JSON_BYTES = integer('MAX_JSON_BYTES', 512 * 1024);
