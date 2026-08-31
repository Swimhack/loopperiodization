# LoopPeriodization CMS operations

The design is in `docs/local-postgres-cms-plan.md`. This file is the runbook.

## Safety model

- Public pages read `/content.json`, generated at publish time. They never
  query the database.
- `/edit` and `/admin` require an `HttpOnly` session cookie and an email in
  `cms_admins`.
- Saving only changes `draft_content`. The API role cannot update
  `published_content` even if a policy were widened.
- Publishing is a database function that copies the draft to published content,
  writes an immutable revision, then regenerates `/content.json`.
- Restoring a revision changes the draft only. It must be reviewed and
  published explicitly.
- Checked-in defaults render if `/content.json` is missing, so a database or
  API outage cannot blank the public site.

## First deployment

1. Create the database, roles, and schema:

   ```sh
   LP_OWNER_PASSWORD=... LP_APP_PASSWORD=... ./db/bootstrap.sh
   sudo -u postgres psql -d loopperiodization -f db/verify-rls.sql
   ```

2. Create the first administrator. There is no public signup.

   ```sh
   cd server
   PGUSER=lp_owner PGPASSWORD=... PGDATABASE=loopperiodization \
     node scripts/create-admin.mjs --email <your-address>
   ```

3. Copy `server/.env.example` to `server/.env`, set `PGPASSWORD` to the
   `lp_app` password and `GROQ_API_KEY` to a Groq key, then start the API:

   ```sh
   cd server
   npm ci --omit=dev
   pm2 start ecosystem.config.cjs
   pm2 save
   ```

4. Add `deploy/nginx-admin-api.conf` to the existing TLS server block, change
   `root` to `/var/www/sites/loopperiodization.com/current`, run `nginx -t`,
   and reload only if the test succeeds.

5. Deploy the static bundle:

   ```sh
   ./deploy/atomic-deploy.sh
   ```

6. Sign in at `/edit`, publish once. That writes the first `content.json`.
   Until then the public site serves the checked-in defaults.

## Adding another administrator

```sh
cd server
PGUSER=lp_owner PGPASSWORD=... PGDATABASE=loopperiodization \
  node scripts/create-admin.mjs --email <address>
```

The script inserts both `app.users` and `cms_admins`. Authentication alone
never grants CMS access. No administrator is seeded by `db/002-seed.sql`; this
script is the only way one is created.

## The editor

`/edit` and `/admin` are the same page. `/edit` opens on the AI assistant,
`/admin` opens on the field list. Their previews are `/edit/preview` and
`/admin/preview`. Both are laid out for a phone first and expand to a
side-by-side preview on a wide screen. Access is the existing `HttpOnly`
session cookie; there is no separate editor login.

## AI editing

Inference runs on the server against **one environment variable,
`GROQ_API_KEY`**. Nothing model-related reaches the browser, and administrators
neither supply nor store a key. Leave the variable unset and the assistant
switches itself off with a notice; fields, preview, publishing, and history all
keep working.

Set it in `server/.env` (never in the repository, and never in the client
bundle):

```sh
GROQ_API_KEY=<key from https://console.groq.com/keys>
```

Then `pm2 restart loopperiodization-api`. Optional overrides, all with working
defaults, are listed in `server/.env.example`: `GROQ_MODEL`,
`GROQ_SEARCH_MODEL`, `GROQ_MAX_STEPS`, `GROQ_TIMEOUT_MS`, `GROQ_BASE_URL`.

### How a turn runs

`POST /admin-api/cms/agent` streams newline-delimited JSON. The server:

1. validates the session cookie;
2. verifies `is_cms_admin()`;
3. rate-limits the administrator (30 turns an hour);
4. runs a bounded tool loop, at most `GROQ_MAX_STEPS` model round trips;
5. streams every tool call, tool result, and proposed change as it happens.

`GET /admin-api/cms/agent` reports whether a key is configured and which tools
exist, which is what the interface lists before the first prompt.

### The tools

| Tool | What it does |
| --- | --- |
| `web_search` | Groq Compound Mini's built-in web search, restricted to search. No second provider and no second key. |
| `fetch_url` | Reads one public page as text. Private, loopback, link-local, and carrier-grade NAT addresses are refused, and every redirect hop is re-resolved and re-checked before it is followed. |
| `read_cms_document` | Reads another section's draft under the administrator's own identity, so row-level security still applies. |
| `propose_cms_patch` | The only way the model can change anything. |

### What the model cannot do

`propose_cms_patch` addresses fields that already exist by dotted path and
replaces the value with one of the same type. It cannot add, remove, rename,
reorder, or retype anything, cannot reach a section other than the one that is
open, and cannot walk a prototype chain. The result is re-checked with
`sameShape` before it is accepted, which is the same guarantee the renderers in
`src/content/default-content.ts` rely on.

A proposal updates the draft the administrator is looking at. It is not saved
until they save it and not published until they publish it. There is no code
path from the assistant to `publish_cms_document`.

The system prompt carries the voice: first person as Taylor Gohn, no invented
credentials or results, no placeholder addresses or phone numbers, and the
footer attribution to Strickland Technology left alone.

### Tests

```sh
cd server && npm test
```

`test/shape.test.mjs` covers `sameShape` and the patch rules. `test/agent.test.mjs`
runs the whole tool loop against a scripted network: every tool, the rejection
of a structure-changing patch, the refusal to read private addresses, and the
step ceiling.

## Rollback

Content rollback: restore a CMS revision from the editor's History tab, review,
then publish.

Static bundle rollback:

```sh
SITE_ROOT=/var/www/sites/loopperiodization.com ./deploy/rollback.sh
```

Pass a release ID to select a specific retained release.

Whole cutover: restore the previous nginx `root` (the
`loopperiodization.stricklandai.com` path) and reload. The old build is left
in place until the new stack has been verified.
