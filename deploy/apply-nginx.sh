#!/usr/bin/env bash
#
# Repoints the live vhost at the atomic-release docroot and installs the CMS
# locations. Reloads nginx only after `nginx -t` succeeds.
#
# The previous root is left on disk so the whole cutover can be reversed by
# restoring the backed-up config.

set -euo pipefail

CONF="${CONF:-/etc/nginx/sites-enabled/loopperiodization.com.conf}"
SNIPPET_SRC="${SNIPPET_SRC:-$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/nginx-admin-api.conf}"
SITE_ROOT="${SITE_ROOT:-/var/www/sites/loopperiodization.com}"
OLD_ROOT="/var/www/sites/loopperiodization.stricklandai.com/app/dist"
NEW_ROOT="$SITE_ROOT/current"
BACKUP="${CONF}.bak.$(date -u +%Y%m%dT%H%M%SZ)"

if [[ ! -f "$CONF" ]]; then
  echo "nginx config not found: $CONF" >&2
  exit 1
fi
if [[ ! -f "$SNIPPET_SRC" ]]; then
  echo "snippet not found: $SNIPPET_SRC" >&2
  exit 1
fi

sudo mkdir -p "$SITE_ROOT/releases" "$SITE_ROOT/media" "$SITE_ROOT/shared"
sudo chown -R james:www-data "$SITE_ROOT"
sudo chmod 775 "$SITE_ROOT" "$SITE_ROOT/releases" "$SITE_ROOT/media" "$SITE_ROOT/shared"

# A placeholder current symlink so nginx -t succeeds before the first deploy.
if [[ ! -e "$NEW_ROOT" ]]; then
  mkdir -p "$SITE_ROOT/releases/placeholder"
  printf '<!doctype html><title>LoopPeriodization</title>\n' > "$SITE_ROOT/releases/placeholder/index.html"
  ln -sfn "$SITE_ROOT/releases/placeholder" "$NEW_ROOT"
fi

sudo mkdir -p /home/james/nginx-backups
sudo mv /etc/nginx/sites-enabled/loopperiodization.com.conf.bak.* /home/james/nginx-backups/ 2>/dev/null || true
sudo chown -R james:james /home/james/nginx-backups

sudo cp -a "$CONF" "$BACKUP"
# Keep the backup out of sites-enabled: nginx loads every file in that directory.
sudo mv "$BACKUP" "/home/james/nginx-backups/$(basename "$BACKUP")"
BACKUP="/home/james/nginx-backups/$(basename "$BACKUP")"
echo "Backed up $CONF -> $BACKUP"

TMP_CONF="$(python3 - "$CONF" "$SNIPPET_SRC" "$OLD_ROOT" "$NEW_ROOT" <<'PY'
import pathlib, tempfile, sys, re
conf_path, snippet_path, old_root, new_root = sys.argv[1:]
text = pathlib.Path(conf_path).read_text()

# Only the TLS server that actually serves the site should change root.
# The port-80 ACME location keeps its existing root; nesting our locations
# inside it is what nginx rejected on the first attempt.
tls_root = re.search(
    r"(listen[^\n]*443[^\n]*\n(?:.*\n)*?\s*)root\s+" + re.escape(old_root) + r";",
    text,
)
if not tls_root:
    # Already pointed at the new root from a previous run.
    tls_root = re.search(
        r"(listen[^\n]*443[^\n]*\n(?:.*\n)*?\s*)root\s+" + re.escape(new_root) + r";",
        text,
    )
if not tls_root:
    raise SystemExit("could not find the TLS server root directive")

start, end = tls_root.span()
updated = text[: tls_root.start(1) + len(tls_root.group(1))] + f"root {new_root};" + text[end:]

marker = "# loopperiodization cms locations"
if marker not in updated:
    snippet = pathlib.Path(snippet_path).read_text()
    include = (
        f"\n    {marker}\n"
        + "\n".join("    " + line if line else "" for line in snippet.splitlines())
        + "\n"
    )
    needle = f"    root {new_root};"
    # Insert after the TLS root we just wrote, not after any other root.
    idx = updated.find(needle, tls_root.start())
    if idx < 0:
        raise SystemExit("could not find TLS root to insert snippet after")
    updated = updated[: idx + len(needle)] + include + updated[idx + len(needle) :]

tmp = pathlib.Path(tempfile.mkstemp(prefix="lp-nginx-", suffix=".conf")[1])
tmp.write_text(updated)
print(tmp)
PY
)"

sudo cp "$TMP_CONF" "$CONF"
rm -f "$TMP_CONF"
echo "updated $CONF"

echo "==> nginx -t"
if ! sudo nginx -t; then
  echo "nginx -t failed; restoring $BACKUP" >&2
  sudo cp "$BACKUP" "$CONF"
  sudo nginx -t
  exit 1
fi
echo "==> reload"
sudo systemctl reload nginx
echo "nginx reloaded. Previous config: $BACKUP"
