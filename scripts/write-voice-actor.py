#!/usr/bin/env python3
"""Resolve the listen-line CMS actor via lp_owner. Never prints emails or ids."""
import os
import pathlib
import subprocess


def read_env(path):
    env = {}
    for line in pathlib.Path(path).read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        env[k] = v.strip().strip('"').strip("'")
    return env


def write_env_key(path, key, value):
    text = pathlib.Path(path).read_text()
    lines = text.splitlines()
    found = False
    out = []
    for line in lines:
        if line.startswith(f"{key}="):
            out.append(f"{key}={value}")
            found = True
        else:
            out.append(line)
    if not found:
        if out and out[-1] != "":
            out.append("")
        out.append(f"{key}={value}")
    pathlib.Path(path).write_text("\n".join(out) + "\n")
    os.chmod(path, 0o600)


owner = read_env("/home/james/loopperiodization/server/.owner-env")
lp_env = "/home/james/loopperiodization/server/.env"
sql = (
    "select u.id::text, u.email "
    "from app.users u "
    "join public.cms_admins a on a.email = u.email "
    "order by u.email "
    "limit 1"
)
env = os.environ.copy()
env.update(
    {
        "PGHOST": owner.get("PGHOST", "127.0.0.1"),
        "PGPORT": owner.get("PGPORT", "5432"),
        "PGDATABASE": owner.get("PGDATABASE", "loopperiodization"),
        "PGUSER": owner.get("PGUSER", "lp_owner"),
        "PGPASSWORD": owner.get("PGPASSWORD", ""),
    }
)
proc = subprocess.run(
    ["psql", "-v", "ON_ERROR_STOP=1", "-At", "-F", "\t", "-c", sql],
    env=env,
    capture_output=True,
    text=True,
    timeout=20,
)
if proc.returncode != 0 or not proc.stdout.strip():
    print("actor_lookup_failed")
    raise SystemExit(1)
user_id, email = proc.stdout.strip().split("\t", 1)
write_env_key(lp_env, "LP_VOICE_ACTOR_USER_ID", user_id)
write_env_key(lp_env, "LP_VOICE_ACTOR_EMAIL", email)
print("actor_written")
