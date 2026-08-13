# LoopPeriodization CMS on local PostgreSQL

This plan replaces Supabase with a first-party API and a PostgreSQL database on
zeroclaw. It supersedes the Supabase-based deployment described in `docs/cms.md`.

## Why

The Supabase project the site was built against (`upyjdalrxinxbqeqjuai`) is
provisioned and controlled by Lovable. It is live, but we cannot administer it,
so we can neither apply the CMS migration nor read the `contact_submissions`
rows it holds. Rather than depend on a database we do not own, the CMS runs on
the PostgreSQL 16 instance already on zeroclaw, behind an API we control.

## Architecture

```text
Browser ──/──────────────► nginx ──► static release (dist)
        ──/content.json──► nginx ──► generated at publish time
        ──/media/────────► nginx ──► SITE_ROOT/media
        ──/admin-api/────► nginx ──► 127.0.0.1:3106 (Node API, PM2)
                                        │
                                        └──► PostgreSQL "loopperiodization"
                                             connected as lp_app (RLS enforced)
```

The public site never talks to the database. Publishing writes `content.json`
into the site root, so a database or API outage cannot affect public pages —
they continue to serve the last published content, and the checked-in defaults
in `src/content/default-content.ts` remain the final fallback.

## Database

Database `loopperiodization` on the existing PostgreSQL 16 instance.

### Roles

| Role | Purpose | Notes |
|---|---|---|
| `lp_owner` | Owns the schema and all objects. Runs migrations. | Never used at runtime. |
| `lp_app` | The only runtime connection role. | `NOSUPERUSER`, `NOBYPASSRLS`, owns nothing. |

Ownership and runtime are separated deliberately. A table's owner is exempt from
its own row-level security policies, so an application connecting as the owner
gets no protection from RLS at all. Every table therefore also sets `FORCE ROW
LEVEL SECURITY`, which subjects the owner to its policies too, and `lp_app` is
granted only the privileges it needs.

RLS restricts which rows a statement may touch; it does not grant access. Table
privileges are still granted explicitly and narrowly — notably
`GRANT UPDATE (draft_content)`, so the API cannot alter `published_content`
even if a policy were mistakenly widened. Publishing goes exclusively through
`publish_cms_document()`.

### Request identity

Supabase policies call `auth.jwt()` and `auth.uid()`, which PostgREST populates
per request. Locally the API sets the identity at the start of every
transaction:

```sql
select set_config('app.user_id', $1, true),
       set_config('app.user_email', $2, true);
```

The third argument, `true`, makes the setting **transaction-local**. This is the
single most important detail in the design. A session-scoped setting persists on
the pooled connection after the request finishes, so the next request to borrow
that connection inherits the previous user's identity. Transaction scope makes
the value vanish on commit or rollback.

`app.current_user_id()` and `app.current_user_email()` read those settings with
`current_setting(..., true)` so a missing value yields NULL rather than an
error, and are marked `STABLE`.

### Policy conventions

- Default deny. A table with RLS enabled and no matching policy returns no rows.
- Policies call `(select app.current_user_email())` rather than the bare
  function, so the planner evaluates it once as an InitPlan instead of once per
  row. On large scans this is the difference between a constant and a per-row
  function call.
- Columns referenced by policies are indexed.
- `SECURITY DEFINER` functions pin `search_path` and are `REVOKE ALL FROM
  PUBLIC` before being granted to `lp_app` only.
- `cms_published_documents` keeps `security_barrier = true`, so the view's own
  qualifiers run before any user-supplied predicate that might leak values.

### Tables

Carried over from the Supabase migration, with `auth.users` references replaced
by `app_users`:

- `cms_admins`, `cms_documents`, `cms_revisions`, view
  `cms_published_documents`, functions `is_cms_admin()`,
  `publish_cms_document()`, `restore_cms_revision()`, and the `touch` trigger.
- `contact_submissions`, unchanged in shape.

New, replacing Supabase Auth:

- `app_users` — `id`, `email` (citext, unique), `password_hash`, `created_at`,
  `last_login_at`, `failed_attempts`, `locked_until`.
- `app_sessions` — `id`, `user_id`, `token_hash`, `created_at`, `last_seen_at`,
  `expires_at`, `revoked_at`, `user_agent`, `ip`.

## Authentication

Deliberately different from the Supabase version, which stores a JWT in
`localStorage` where any cross-site scripting flaw can read it.

- **Passwords**: argon2id. Never logged, never returned.
- **Sessions**: 256 bits from `crypto.randomBytes`, returned to the browser as
  an opaque token and stored only as a SHA-256 hash. A database disclosure
  therefore does not yield usable sessions.
- **Cookie**: `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`. JavaScript
  cannot read it, and it is not sent on cross-site requests.
- **Expiry**: idle timeout and a shorter absolute cap; `last_seen_at` refreshes
  on use.
- **Revocation**: server-side, immediate — the advantage over stateless JWTs.
- **Lockout**: failed attempts counted per account with a growing delay;
  responses do not distinguish unknown user from wrong password.
- **No public signup.** Administrators are created with `scripts/create-admin.mjs`
  and must also appear in `cms_admins`; authentication alone never grants CMS
  access.

Because the cookie is `SameSite=Strict` and the admin is same-origin, CSRF is
covered for state-changing requests; the API additionally rejects requests whose
`Origin` is not the site origin.

## API

Served on `127.0.0.1:3106`, proxied at `/admin-api/`.

| Method | Path | Auth |
|---|---|---|
| `POST` | `/api/auth/login` | public, rate-limited |
| `POST` | `/api/auth/logout` | session |
| `GET` | `/api/auth/me` | session |
| `GET` | `/api/cms/documents` | admin |
| `PATCH` | `/api/cms/documents/:key/draft` | admin |
| `POST` | `/api/cms/documents/:key/publish` | admin |
| `GET` | `/api/cms/documents/:key/revisions` | admin |
| `POST` | `/api/cms/revisions/:id/restore` | admin |
| `POST` | `/api/cms/media` | admin |
| `POST` | `/api/cms/chat` | admin, rate-limited |
| `POST` | `/api/contact` | public, rate-limited |

Every authenticated handler opens a transaction, sets the identity settings, and
runs its statements as `lp_app`. Authorization is enforced twice: in the handler
and again by RLS.

### AI editing

Unchanged in contract from `docs/cms.md`. The administrator supplies their own
Anthropic key, held only in `sessionStorage` and sent per request. The server
validates the session, confirms `is_cms_admin()`, rate-limits, calls Anthropic,
and rejects any response that changes keys, types, nesting depth, or array
lengths. AI output updates the local draft editor only; it is never saved or
published without an explicit administrator action.

## Media

Uploads are written to `SITE_ROOT/media`, a sibling of `releases/`, and served
by nginx at `/media/`. It must sit outside the release directories:
`atomic-deploy.sh` swaps the `current` symlink between releases and prunes old
ones, so uploads stored inside a release would be deleted by a later deploy.

Filenames are generated server-side, never taken from the client. Only a fixed
list of image MIME types is accepted, with a size cap, and the directory is
served with no execution.

## Publishing

`publish_cms_document()` remains the only path from draft to published content,
and still writes an immutable revision. After it commits, the API regenerates
`content.json` by writing a temporary file and renaming it over the old one, so
a reader never observes a partial file.

## Frontend changes

`@supabase/supabase-js` is removed. Thirteen call sites change:

| File | Change |
|---|---|
| `src/integrations/supabase/client.ts` | Replaced by `src/lib/api.ts`, a typed `fetch` client sending `credentials: 'include'`. |
| `src/components/ContactForm.tsx` | `POST /admin-api/api/contact`. |
| `src/content/cms.tsx` | Fetches `/content.json`; admin preview fetches drafts from the API. |
| `src/pages/Admin.tsx` | Cookie login/logout/session, and API calls for documents, drafts, publish, revisions, restore, and upload. |
| `src/integrations/supabase/types.ts` | Replaced by hand-written types in `src/lib/api-types.ts`. |

`editor-utils.ts` and `content.test.ts` only import the `Json` type and need a
one-line change each.

## Deployment

1. Create the database, roles, and schema.
2. Create the first administrator.
3. Start the API under PM2, `pm2 save`.
4. Add the `/admin-api/` and `/media/` locations, and repoint the docroot to
   `/var/www/sites/loopperiodization.com/current`. Run `nginx -t` before
   reloading.
5. Deploy the bundle with `deploy/atomic-deploy.sh`.
6. Publish once to generate the first `content.json`.

The docroot move is required: nginx currently serves
`/var/www/sites/loopperiodization.stricklandai.com/app/dist`, which
`atomic-deploy.sh` does not write to.

## Rollback

- Content: restore a revision in `/admin`, review, publish.
- Bundle: `SITE_ROOT=/var/www/sites/loopperiodization.com ./deploy/rollback.sh`.
- Whole cutover: repoint the nginx root at the previous docroot and reload. The
  old build is left in place until the new stack has been verified.

## Verification

- `lp_app` cannot read `cms_documents.draft_content` without an identity set.
- Setting a non-admin identity returns zero CMS rows.
- The identity does not survive across transactions on a pooled connection.
- Login rejects unknown users and wrong passwords identically, and locks out.
- The session cookie is `HttpOnly`, `Secure`, `SameSite=Strict`.
- Draft save, publish, revision restore, and media upload all work end to end.
- AI editing rejects a shape-changing response.
- Stopping the API leaves the public site fully functional.
- The contact form persists a submission.

## Open item

`contact_submissions` in the Lovable-owned Supabase project can only be read
with that project's `service_role` key. Until it is exported, any enquiry
submitted before cutover stays there. The new table is created empty and rows
can be imported later without schema changes.
