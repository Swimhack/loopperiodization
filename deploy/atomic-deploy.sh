#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="${REPO_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
SITE_ROOT="${SITE_ROOT:-/var/www/sites/loopperiodization.com}"
KEEP_RELEASES="${KEEP_RELEASES:-5}"

cd "$REPO_DIR"

if [[ -d .git && -n "$(git status --porcelain)" && "${ALLOW_DIRTY:-0}" != "1" ]]; then
  echo "Refusing to deploy a dirty working tree. Commit first or set ALLOW_DIRTY=1." >&2
  exit 1
fi

npm ci --no-audit --no-fund
npm run typecheck
npm test
npm run build

test -f dist/index.html
test -d dist/assets

mkdir -p "$SITE_ROOT/releases" "$SITE_ROOT/media" "$SITE_ROOT/shared"
if [[ -d .git ]]; then
  SHA="$(git rev-parse --short=12 HEAD)"
else
  SHA="nogit"
fi
RELEASE_ID="$(date -u +%Y%m%dT%H%M%SZ)-$SHA"
STAGING="$SITE_ROOT/releases/.staging-$RELEASE_ID"
RELEASE="$SITE_ROOT/releases/$RELEASE_ID"

rm -rf "$STAGING"
mkdir -p "$STAGING"
cp -a dist/. "$STAGING/"
mv "$STAGING" "$RELEASE"

# Same-filesystem symlink swap: nginx sees either the old complete release or
# the new complete release, never a partially copied directory.
ln -s "$RELEASE" "$SITE_ROOT/.current-$RELEASE_ID"
mv -Tf "$SITE_ROOT/.current-$RELEASE_ID" "$SITE_ROOT/current"

printf '%s\n' "$RELEASE_ID" > "$SITE_ROOT/LAST_DEPLOY"

# Retain enough complete releases for immediate rollback.
mapfile -t OLD_RELEASES < <(
  ls -1dt "$SITE_ROOT"/releases/* 2>/dev/null | tail -n "+$((KEEP_RELEASES + 1))"
)
if ((${#OLD_RELEASES[@]})); then
  rm -rf -- "${OLD_RELEASES[@]}"
fi

echo "Deployed $RELEASE_ID"
