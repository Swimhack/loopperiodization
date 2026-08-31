-- RLS and privilege checks. Run as a superuser after db/bootstrap.sh:
--
--   sudo -u postgres psql -d loopperiodization -f db/verify-rls.sql
--
-- Every assertion below is a SELECT that returns a single boolean. A false
-- value means the corresponding guarantee is broken.

\set ON_ERROR_STOP on

\echo === lp_app cannot sidestep RLS ===
select not rolbypassrls as lp_app_has_no_bypassrls
from pg_roles where rolname = 'lp_app';

select not rolsuper as lp_app_is_not_superuser
from pg_roles where rolname = 'lp_app';

\echo === content tables force RLS ===
select relforcerowsecurity as cms_documents_force_rls
from pg_class where relname = 'cms_documents';

select relforcerowsecurity as cms_revisions_force_rls
from pg_class where relname = 'cms_revisions';

select relforcerowsecurity as contact_submissions_force_rls
from pg_class where relname = 'contact_submissions';

\echo === lp_app cannot update published_content ===
select not has_column_privilege('lp_app', 'public.cms_documents', 'published_content', 'UPDATE')
  as lp_app_cannot_update_published_content;

select has_column_privilege('lp_app', 'public.cms_documents', 'draft_content', 'UPDATE')
  as lp_app_can_update_draft_content;

\echo === lp_app has no table privileges on auth tables ===
select not has_table_privilege('lp_app', 'app.users', 'SELECT')
  as lp_app_cannot_select_users;

select not has_table_privilege('lp_app', 'app.sessions', 'SELECT')
  as lp_app_cannot_select_sessions;

\echo === anonymous identity sees no CMS documents ===
set role lp_app;
begin;
select set_config('app.user_id', '', true), set_config('app.user_email', '', true);
select count(*) = 0 as anonymous_sees_no_documents from public.cms_documents;
select count(*) = 0 as anonymous_sees_no_revisions from public.cms_revisions;
commit;
reset role;

\echo === a signed-in non-admin sees no CMS documents ===
set role lp_app;
begin;
select set_config('app.user_id', gen_random_uuid()::text, true),
       set_config('app.user_email', 'not-an-admin@example.com', true);
select count(*) = 0 as non_admin_sees_no_documents from public.cms_documents;
select public.is_cms_admin() = false as non_admin_is_not_cms_admin;
commit;
reset role;

-- Read the address to probe with out of the allowlist rather than naming one
-- here, so no administrator's email lives in the repository. This block reports
-- false until the first administrator exists; create one and re-run.
\echo === an administrator can read documents ===
select email as probe_email from public.cms_admins order by email limit 1 \gset
set role lp_app;
begin;
select set_config('app.user_id', gen_random_uuid()::text, true),
       set_config('app.user_email', :'probe_email', true);
select count(*) > 0 as admin_sees_documents from public.cms_documents;
select public.is_cms_admin() as admin_is_cms_admin;
commit;
reset role;

\echo === identity does not leak across transactions ===
set role lp_app;
begin;
select set_config('app.user_email', :'probe_email', true);
select current_setting('app.user_email', true) = :'probe_email' as set_inside_transaction;
commit;
select coalesce(current_setting('app.user_email', true), '') = '' as cleared_after_commit;
reset role;
