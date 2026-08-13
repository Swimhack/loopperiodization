#!/usr/bin/env bash
#
# Creates the loopperiodization database, its two roles, and the schema.
#
# Idempotent: safe to re-run. Must be run by a user who can reach PostgreSQL as
# a superuser, which on zeroclaw means `sudo -u postgres`.
#
#   LP_OWNER_PASSWORD=... LP_APP_PASSWORD=... ./db/bootstrap.sh
#
# Passwords are written to a 0600 temp file and applied with psql -f, so they
# never appear in the process list.

set -euo pipefail

DB_NAME="${DB_NAME:-loopperiodization}"
: "${LP_OWNER_PASSWORD:?set LP_OWNER_PASSWORD}"
: "${LP_APP_PASSWORD:?set LP_APP_PASSWORD}"

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

su_psql() { sudo -u postgres psql -v ON_ERROR_STOP=1 "$@"; }

sql_literal() {
  printf "%s" "$1" | sed "s/'/''/g"
}

echo "==> Roles"
su_psql -d postgres <<'SQL'
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'lp_owner') then
    create role lp_owner login;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'lp_app') then
    create role lp_app login;
  end if;
end
$$;

-- lp_app is the runtime role. It must never be able to sidestep the policies
-- that protect the content it serves.
alter role lp_app  with login nosuperuser nocreatedb nocreaterole nobypassrls noinherit;
alter role lp_owner with login nosuperuser nocreatedb nocreaterole nobypassrls;
SQL

PW_SQL="$(mktemp)"
chmod 600 "$PW_SQL"
trap 'rm -f "$PW_SQL"' EXIT
{
  printf "alter role lp_owner password '%s';\n" "$(sql_literal "$LP_OWNER_PASSWORD")"
  printf "alter role lp_app password '%s';\n" "$(sql_literal "$LP_APP_PASSWORD")"
} > "$PW_SQL"
su_psql -d postgres < "$PW_SQL"
rm -f "$PW_SQL"
trap - EXIT

echo "==> Database"
if ! su_psql -d postgres -tAc "select 1 from pg_database where datname = '${DB_NAME}'" | grep -q 1; then
  su_psql -d postgres -c "create database ${DB_NAME} owner lp_owner"
  echo "    created ${DB_NAME}"
else
  echo "    ${DB_NAME} already exists"
fi

su_psql -d postgres <<SQL
revoke all on database ${DB_NAME} from public;
grant connect on database ${DB_NAME} to lp_owner, lp_app;
SQL

echo "==> Schema"
su_psql -d "${DB_NAME}" -c "revoke create on schema public from public"
su_psql -d "${DB_NAME}" -f "${HERE}/001-schema.sql"

echo "==> Seed"
su_psql -d "${DB_NAME}" -f "${HERE}/002-seed.sql"

echo
echo "Done. Next:"
echo "  1. Create an administrator:"
echo "       cd server && PGUSER=lp_owner PGPASSWORD=... PGDATABASE=${DB_NAME} \\"
echo "         node scripts/create-admin.mjs --email swimhack@gmail.com"
echo "  2. Start the API, then publish once to generate content.json."
