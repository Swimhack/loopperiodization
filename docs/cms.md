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

## AI editing

The administrator supplies their own Anthropic key, retained only in browser
`sessionStorage`. The browser sends the key and current draft to
`/admin-api/cms/chat`.

The server:

1. validates the session cookie;
2. verifies `is_cms_admin()`;
3. rate-limits the administrator;
4. sends the content to Anthropic;
5. rejects any response that changes keys, types, nesting, or array lengths.

AI output updates the local draft editor only. It is never saved or published
without explicit administrator actions.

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
