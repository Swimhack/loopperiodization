/**
 * Kept apart from http.mjs so modules that only need to raise a status — the
 * patch engine, the tool implementations, the agent loop — can be imported and
 * unit tested without loading runtime configuration or a database pool.
 */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
