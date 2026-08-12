#!/usr/bin/env bash
set -euo pipefail

SITE_ROOT="${SITE_ROOT:-/var/www/sites/loopperiodization.com}"
TARGET="${1:-}"

if [[ -z "$TARGET" ]]; then
  mapfile -t RELEASES < <(ls -1dt "$SITE_ROOT"/releases/* 2>/dev/null)
  CURRENT="$(readlink -f "$SITE_ROOT/current" 2>/dev/null || true)"
  for release in "${RELEASES[@]}"; do
    if [[ "$(readlink -f "$release")" != "$CURRENT" ]]; then
      TARGET="$(basename "$release")"
      break
    fi
  done
fi

if [[ -z "$TARGET" || ! -f "$SITE_ROOT/releases/$TARGET/index.html" ]]; then
  echo "Usage: $0 [release-id]" >&2
  echo "No complete rollback release found." >&2
  exit 1
fi

ln -s "$SITE_ROOT/releases/$TARGET" "$SITE_ROOT/.rollback-$TARGET"
mv -Tf "$SITE_ROOT/.rollback-$TARGET" "$SITE_ROOT/current"
printf '%s\n' "$TARGET" > "$SITE_ROOT/LAST_DEPLOY"
echo "Rolled back to $TARGET"
