# LoopPeriodization CMS operations

## Safety model

- Public pages query `cms_published_documents`, a column-limited view. They
  cannot query draft content.
- `/admin` requires a Supabase session and an email in `cms_admins`.
- Saving only changes `draft_content`.
- Publishing is a database function that copies the draft to published content
  and writes an immutable revision.
- Restoring a revision changes the draft only. It must be reviewed and
  published explicitly.
- Checked-in defaults render if Supabase is unavailable, so content API failure
  cannot blank the public site.

## First deployment

1. Apply `supabase/migrations/20260812183500_cms.sql`.
2. Create the initial Supabase Auth user for `swimhack@gmail.com` in the
   Supabase dashboard. Public signup should remain disabled.
3. Confirm anonymous access:
   - can select `cms_published_documents`;
   - cannot select `cms_documents`, `cms_revisions`, or `cms_admins`.
4. Confirm the approved user can sign in at `/admin`, save a draft, preview it,
   publish it, and restore a previous revision.
5. Add `deploy/nginx-admin-api.conf` to the existing TLS server block and reload
   nginx only after `nginx -t` succeeds.
6. Deploy the static bundle with `deploy/atomic-deploy.sh`.

The CMS migration is additive. It does not delete or rewrite
`contact_submissions`.

## Adding another administrator

Create or invite the user in Supabase Auth, then add the lowercase email:

```sql
insert into public.cms_admins (email)
values ('editor@example.com')
on conflict do nothing;
```

Authentication alone never grants CMS access.

## AI editing

The admin supplies their own Anthropic key, retained only in browser
`sessionStorage`. The browser sends the key and current draft to
`/admin-api/cms/chat`.

The server:

1. validates the Supabase access token;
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
