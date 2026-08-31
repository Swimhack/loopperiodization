# LoopPeriodization CMS operations

The design is in `docs/local-postgres-cms-plan.md`. This file is the runbook.

## Safety model

- Public pages read `/content.json`, generated at publish time. They never
  query the database.
- `/admin` requires an `HttpOnly` session cookie and an email in `cms_admins`.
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
     node scripts/create-admin.mjs --email swimhack@gmail.com
   ```

3. Copy `server/.env.example` to `server/.env`, set `PGPASSWORD` to the
   `lp_app` password, then start the API:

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

6. Sign in at `/admin`, publish once. That writes the first `content.json`.
   Until then the public site serves the checked-in defaults.

## Adding another administrator

```sh
cd server
PGUSER=lp_owner PGPASSWORD=... PGDATABASE=loopperiodization \
  node scripts/create-admin.mjs --email editor@example.com
```

The script inserts both `app.users` and `cms_admins`. Authentication alone
never grants CMS access.

## The editor

`/edit` is the address the site owner uses. `/admin` is the same screen under
its original address and continues to work; `/edit/preview` and
`/admin/preview` are likewise the same page.

The layout is mobile-first. On a phone it is one column with tabs at the bottom
— Chat, Fields, Preview — and the composer sits directly above them. From
1024px the preview moves alongside the chat. There is no third column.

Chat is the primary surface. The field tree is one tap away and is the right
tool for anything a model should not touch: a booking URL, an image, an exact
email address.

## AI editing

The assistant runs on the server. An administrator never pastes a model
credential into the browser.

### Switching it on

Set `GROQ_API_KEY` in `server/.env` and restart the API:

```sh
cd server
pm2 restart loopperiodization-api
pm2 logs loopperiodization-api --lines 20
```

Startup logs which state it is in:

```
[api] editor AI enabled: openai/gpt-oss-120b with web search via groq/compound-mini
[api] editor AI disabled — set GROQ_API_KEY to enable /edit chat, tools, and web search
```

Free keys come from <https://console.groq.com/keys>. The key belongs in
`server/.env` and nowhere else — not in the repository, not in the built bundle,
not in a browser. `/edit` says plainly that AI editing is off when the key is
absent, and every field remains editable by hand.

Two models, both on the free tier, because they do different jobs:

| Variable | Default | Job |
| --- | --- | --- |
| `GROQ_MODEL` | `openai/gpt-oss-120b` | Runs the tool loop. Needs function calling. |
| `GROQ_SEARCH_MODEL` | `groq/compound-mini` | Answers `web_search`. Groq runs the search server-side, so web search needs no second provider account. |

`GROQ_MAX_STEPS` (default 6) caps the tool calls in one turn. The free tier
meters tokens per minute, so the loop trims tool output the model has already
acted on and keeps only the newest whole. If a turn is rate limited the chat says
so and the request is safe to repeat.

### The tools

Each tool call appears in the chat as it runs, with its query, the sources it
found, or the fields it changed.

| Tool | What it does |
| --- | --- |
| `web_search` | Searches the live web and returns an answer with sources. |
| `fetch_url` | Reads one public http(s) page as text. Refuses non-public addresses and re-checks every redirect. |
| `read_cms_document` | Reads a document as a list of editable field paths and values. |
| `propose_cms_patch` | Proposes text changes for review. Writes nothing. |

### What the assistant cannot do

- It cannot save and it cannot publish. `propose_cms_patch` returns a diff. The
  edits reach the working draft when the administrator taps Apply, and reach the
  live site only when they separately save and publish.
- It cannot change structure. A patch replaces the text at existing field paths.
  Adding, removing, renaming, or reordering a field is rejected, as is changing a
  field that is not text, and the finished document is checked against
  `sameShape()` regardless.
- It cannot see anything outside the CMS documents. The draft the browser sends
  is accepted only if it still has the shape of the stored draft.

Requests are rate limited per administrator (40 an hour) on top of the session
and `is_cms_admin()` checks every other CMS route uses.

### Optional: your own Anthropic key

`/admin-api/cms/chat` still accepts a whole-document rewrite against a key the
administrator supplies per request, kept only in browser `sessionStorage` and
never stored on the server. It is an upgrade, not a requirement, and `/edit` does
not use it.

## Local development

The dev server proxies `/admin-api/` to `http://127.0.0.1:3106` the way nginx
does in production, so `/edit` works locally against a running API:

```sh
cd server && npm start   # in one shell
npm run dev              # in another, then open http://127.0.0.1:8080/edit
```

Point it elsewhere with `VITE_DEV_API_TARGET`.

## Rollback

Content rollback: restore a CMS revision in `/admin`, review, then publish.

Static bundle rollback:

```sh
SITE_ROOT=/var/www/sites/loopperiodization.com ./deploy/rollback.sh
```

Pass a release ID to select a specific retained release.

Whole cutover: restore the previous nginx `root` (the
`loopperiodization.stricklandai.com` path) and reload. The old build is left
in place until the new stack has been verified.
