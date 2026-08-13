-- LoopPeriodization CMS — PostgreSQL schema.
--
-- Applied as lp_owner inside database "loopperiodization".
-- Roles and the database itself are created by db/bootstrap.sh.
--
-- Authorization model:
--   * lp_owner owns every object and is never used at runtime.
--   * lp_app is the only runtime role. It owns nothing and holds no BYPASSRLS.
--   * Content tables force RLS, so ownership confers no exemption.
--   * Auth tables grant lp_app nothing at all and are reached only through
--     security definer functions, which is stricter than a policy.

\set ON_ERROR_STOP on

begin;

-- Every object below is owned by lp_owner regardless of who runs the file.
set role lp_owner;

create schema if not exists app;

revoke all on schema app from public;
grant usage on schema app, public to lp_app;

-- ---------------------------------------------------------------------------
-- Request identity
-- ---------------------------------------------------------------------------
-- The API sets these at the start of every transaction with the third argument
-- of set_config() as true, making them transaction-local. Session-local values
-- would survive on a pooled connection and be inherited by the next request,
-- which is how this pattern becomes a cross-account data leak.

create or replace function app.current_user_id()
returns uuid
language sql
stable
set search_path = pg_catalog
as $$
  select nullif(current_setting('app.user_id', true), '')::uuid;
$$;

create or replace function app.current_user_email()
returns text
language sql
stable
set search_path = pg_catalog
as $$
  select lower(nullif(current_setting('app.user_email', true), ''));
$$;

-- ---------------------------------------------------------------------------
-- Authentication
-- ---------------------------------------------------------------------------

create table app.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique
    check (email = lower(email) and char_length(email) between 3 and 255),
  password_hash text not null,
  created_at timestamptz not null default now(),
  last_login_at timestamptz,
  failed_attempts integer not null default 0 check (failed_attempts >= 0),
  locked_until timestamptz
);

create table app.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app.users(id) on delete cascade,
  -- Only the SHA-256 of the token is stored, so a database disclosure does not
  -- hand over usable sessions.
  token_hash bytea not null unique,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null,
  absolute_expires_at timestamptz not null,
  revoked_at timestamptz,
  user_agent text,
  ip inet
);

create index sessions_user_idx on app.sessions (user_id);
create index sessions_expires_idx on app.sessions (expires_at);

-- Enabled but not forced: lp_app is granted no privileges on these tables, so
-- it is denied outright, while the security definer functions below still run
-- as the owner.
alter table app.users enable row level security;
alter table app.sessions enable row level security;

create or replace function app.login_start(p_email text)
returns table (user_id uuid, password_hash text, locked boolean)
language sql
security definer
set search_path = app, pg_catalog
as $$
  select u.id,
         u.password_hash,
         (u.locked_until is not null and u.locked_until > now())
  from app.users u
  where u.email = lower(p_email);
$$;

create or replace function app.login_failed(
  p_email text,
  p_max_attempts integer default 5,
  p_lockout interval default interval '15 minutes'
)
returns void
language sql
security definer
set search_path = app, pg_catalog
as $$
  update app.users
  set failed_attempts = failed_attempts + 1,
      locked_until = case
        when failed_attempts + 1 >= p_max_attempts then now() + p_lockout
        else locked_until
      end
  where email = lower(p_email);
$$;

create or replace function app.login_succeeded(p_user uuid)
returns void
language sql
security definer
set search_path = app, pg_catalog
as $$
  update app.users
  set failed_attempts = 0,
      locked_until = null,
      last_login_at = now()
  where id = p_user;
$$;

create or replace function app.session_create(
  p_user uuid,
  p_token_hash bytea,
  p_idle interval,
  p_absolute interval,
  p_user_agent text,
  p_ip inet
)
returns timestamptz
language sql
security definer
set search_path = app, pg_catalog
as $$
  insert into app.sessions (
    user_id, token_hash, expires_at, absolute_expires_at, user_agent, ip
  )
  values (
    p_user,
    p_token_hash,
    now() + p_idle,
    now() + p_absolute,
    left(coalesce(p_user_agent, ''), 400),
    p_ip
  )
  returning absolute_expires_at;
$$;

-- Resolving a session also slides the idle window, capped by the absolute one.
create or replace function app.session_resolve(p_token_hash bytea, p_idle interval)
returns table (user_id uuid, email text)
language plpgsql
security definer
set search_path = app, pg_catalog
as $$
begin
  return query
  update app.sessions s
  set last_seen_at = now(),
      expires_at = least(now() + p_idle, s.absolute_expires_at)
  from app.users u
  where s.token_hash = p_token_hash
    and u.id = s.user_id
    and s.revoked_at is null
    and s.expires_at > now()
    and s.absolute_expires_at > now()
  returning s.user_id, u.email;
end;
$$;

create or replace function app.session_revoke(p_token_hash bytea)
returns void
language sql
security definer
set search_path = app, pg_catalog
as $$
  update app.sessions
  set revoked_at = now()
  where token_hash = p_token_hash
    and revoked_at is null;
$$;

create or replace function app.session_revoke_all(p_user uuid)
returns void
language sql
security definer
set search_path = app, pg_catalog
as $$
  update app.sessions
  set revoked_at = now()
  where user_id = p_user
    and revoked_at is null;
$$;

create or replace function app.session_purge()
returns integer
language sql
security definer
set search_path = app, pg_catalog
as $$
  with removed as (
    delete from app.sessions
    where absolute_expires_at < now() - interval '7 days'
    returning 1
  )
  select count(*)::integer from removed;
$$;

-- ---------------------------------------------------------------------------
-- CMS
-- ---------------------------------------------------------------------------

create table public.cms_admins (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);

-- Security definer so it can read cms_admins without recursing through the
-- policies that call it. cms_admins deliberately does not force RLS.
create or replace function public.is_cms_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select exists (
    select 1
    from public.cms_admins
    where email = (select app.current_user_email())
  );
$$;

create table public.cms_documents (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z][a-z0-9_-]*$'),
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '' check (char_length(description) <= 500),
  published_content jsonb not null default '{}'::jsonb
    check (jsonb_typeof(published_content) = 'object'),
  draft_content jsonb not null default '{}'::jsonb
    check (jsonb_typeof(draft_content) = 'object'),
  version integer not null default 1 check (version > 0),
  published_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references app.users(id) on delete set null
);

create table public.cms_revisions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.cms_documents(id) on delete cascade,
  version integer not null check (version > 0),
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid references app.users(id) on delete set null,
  unique (document_id, version)
);

create index cms_revisions_document_created_idx
  on public.cms_revisions (document_id, created_at desc);

-- Published columns only. RLS cannot hide a single column from a SELECT on
-- cms_documents, so drafts are kept out of reach by exposing this view instead.
create view public.cms_published_documents
with (security_barrier = true)
as
select
  key,
  title,
  description,
  published_content,
  version,
  published_at
from public.cms_documents;

create or replace function public.touch_cms_document()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_catalog
as $$
begin
  new.updated_at = now();
  new.updated_by = app.current_user_id();
  return new;
end;
$$;

create trigger cms_documents_touch
before update on public.cms_documents
for each row execute function public.touch_cms_document();

create or replace function public.publish_cms_document(
  document_key text,
  revision_note text default ''
)
returns public.cms_documents
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  next_document public.cms_documents;
begin
  if not public.is_cms_admin() then
    raise exception 'CMS administrator access required' using errcode = '42501';
  end if;

  update public.cms_documents
  set
    published_content = draft_content,
    version = version + 1,
    published_at = now()
  where key = document_key
  returning * into next_document;

  if next_document.id is null then
    raise exception 'Unknown CMS document: %', document_key using errcode = 'P0002';
  end if;

  insert into public.cms_revisions (
    document_id,
    version,
    content,
    note,
    created_by
  ) values (
    next_document.id,
    next_document.version,
    next_document.published_content,
    left(coalesce(revision_note, ''), 500),
    app.current_user_id()
  );

  return next_document;
end;
$$;

create or replace function public.restore_cms_revision(revision_id uuid)
returns public.cms_documents
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  revision public.cms_revisions;
  next_document public.cms_documents;
begin
  if not public.is_cms_admin() then
    raise exception 'CMS administrator access required' using errcode = '42501';
  end if;

  select * into revision
  from public.cms_revisions
  where id = revision_id;

  if revision.id is null then
    raise exception 'Unknown CMS revision' using errcode = 'P0002';
  end if;

  update public.cms_documents
  set draft_content = revision.content
  where id = revision.document_id
  returning * into next_document;

  return next_document;
end;
$$;

-- ---------------------------------------------------------------------------
-- Contact form
-- ---------------------------------------------------------------------------

create table public.contact_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 255),
  goal text check (goal is null or char_length(goal) <= 200),
  message text not null check (char_length(message) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index contact_submissions_created_idx
  on public.contact_submissions (created_at desc);

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
-- Policies are written for every role rather than a named one, and key off the
-- request identity instead. That way the security definer functions above,
-- which execute as lp_owner, are governed by the same rule as lp_app.

alter table public.cms_admins enable row level security;

alter table public.cms_documents enable row level security;
alter table public.cms_documents force row level security;

alter table public.cms_revisions enable row level security;
alter table public.cms_revisions force row level security;

alter table public.contact_submissions enable row level security;
alter table public.contact_submissions force row level security;

-- An administrator may see only their own row here.
create policy cms_admins_read_self
  on public.cms_admins for select
  using (email = (select app.current_user_email()));

create policy cms_documents_admin_read
  on public.cms_documents for select
  using ((select public.is_cms_admin()));

create policy cms_documents_admin_write
  on public.cms_documents for update
  using ((select public.is_cms_admin()))
  with check ((select public.is_cms_admin()));

create policy cms_revisions_admin_read
  on public.cms_revisions for select
  using ((select public.is_cms_admin()));

create policy cms_revisions_admin_insert
  on public.cms_revisions for insert
  with check ((select public.is_cms_admin()));

-- The public contact form has no identity, so inserts are open. Column checks
-- above bound the payload. Reading requires an administrator. Anonymous
-- INSERT ... RETURNING is rejected, because RETURNING is evaluated under the
-- SELECT policy.
create policy contact_submissions_public_insert
  on public.contact_submissions for insert
  with check (true);

create policy contact_submissions_admin_read
  on public.contact_submissions for select
  using ((select public.is_cms_admin()));

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------
-- RLS narrows what a statement may touch; it never grants. Privileges stay
-- minimal so that a mistakenly widened policy still cannot publish content or
-- forge a revision: publishing exists only inside publish_cms_document().

grant select on public.cms_admins to lp_app;
grant select on public.cms_documents to lp_app;
grant update (draft_content) on public.cms_documents to lp_app;
grant select on public.cms_revisions to lp_app;
grant select on public.cms_published_documents to lp_app;
grant insert, select on public.contact_submissions to lp_app;

revoke all on function public.is_cms_admin() from public;
revoke all on function public.publish_cms_document(text, text) from public;
revoke all on function public.restore_cms_revision(uuid) from public;
grant execute on function public.is_cms_admin() to lp_app;
grant execute on function public.publish_cms_document(text, text) to lp_app;
grant execute on function public.restore_cms_revision(uuid) to lp_app;

revoke all on function app.current_user_id() from public;
revoke all on function app.current_user_email() from public;
revoke all on function app.login_start(text) from public;
revoke all on function app.login_failed(text, integer, interval) from public;
revoke all on function app.login_succeeded(uuid) from public;
revoke all on function app.session_create(uuid, bytea, interval, interval, text, inet) from public;
revoke all on function app.session_resolve(bytea, interval) from public;
revoke all on function app.session_revoke(bytea) from public;
revoke all on function app.session_revoke_all(uuid) from public;
revoke all on function app.session_purge() from public;

grant execute on function app.current_user_id() to lp_app;
grant execute on function app.current_user_email() to lp_app;
grant execute on function app.login_start(text) to lp_app;
grant execute on function app.login_failed(text, integer, interval) to lp_app;
grant execute on function app.login_succeeded(uuid) to lp_app;
grant execute on function app.session_create(uuid, bytea, interval, interval, text, inet) to lp_app;
grant execute on function app.session_resolve(bytea, interval) to lp_app;
grant execute on function app.session_revoke(bytea) to lp_app;
grant execute on function app.session_revoke_all(uuid) to lp_app;
grant execute on function app.session_purge() to lp_app;

commit;
