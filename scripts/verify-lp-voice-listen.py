#!/usr/bin/env python3
"""Verify silent listen webhook. No live customer call. Never prints secrets."""
import json
import os
import pathlib
import sys
import urllib.error
import urllib.request

UA = {"User-Agent": "Mozilla/5.0 (compatible; LP-voice-verify/1.0)"}


def env(path):
    out = {}
    for line in pathlib.Path(path).read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        out[k] = v.strip().strip('"').strip("'")
    return out


def fetch(url, data=None, headers=None, method=None):
    req = urllib.request.Request(url, data=data, headers={**UA, **(headers or {})}, method=method)
    try:
        with urllib.request.urlopen(req, timeout=40) as res:
            return res.status, res.read()
    except urllib.error.HTTPError as err:
        return err.code, err.read()


ok = True


def check(name, cond, detail=""):
    global ok
    if not cond:
        ok = False
    print(f"{'PASS' if cond else 'FAIL'}  {name}{(' — ' + detail) if detail else ''}")


lp = env("/home/james/loopperiodization/server/.env")
secret = lp.get("LP_VOICE_WEBHOOK_SECRET") or ""
check("webhook secret present", bool(secret))
check("phone display present", bool(lp.get("LP_VOICE_PHONE_DISPLAY")))

unauth, _ = fetch(
    "http://127.0.0.1:3106/api/voice",
    data=json.dumps({"message": {"type": "status-update", "status": "in-progress"}}).encode(),
    headers={"Content-Type": "application/json"},
    method="POST",
)
check("unauth webhook is 401", unauth == 401, f"status={unauth}")

hdrs = {"Content-Type": "application/json", "x-vapi-secret": secret}
st, raw = fetch(
    "http://127.0.0.1:3106/api/voice",
    data=json.dumps({"message": {"type": "status-update", "status": "in-progress", "call": {"id": "verify-listen"}}}).encode(),
    headers=hdrs,
    method="POST",
)
try:
    body = json.loads(raw.decode())
except Exception:
    body = {}
check("live status 200", st == 200, f"status={st}")
check("line marked live", body.get("live") is True)
check("no spoken greeting in events", all("hello" not in str(e.get("text", "")).lower() for e in body.get("events") or []))

about = pathlib.Path("/var/www/sites/loopperiodization.com/shared/content.json")
original = json.loads(about.read_text())
orig_heading = ((original.get("documents") or {}).get("about") or {}).get("heading") or ""

st2, raw2 = fetch(
    "http://127.0.0.1:3106/api/voice",
    data=json.dumps({
        "message": {
            "type": "transcript",
            "role": "user",
            "transcriptType": "final",
            "transcript": "When people land on the about page I want the heading to say Silent listen verify heading.",
            "call": {"id": "verify-listen"},
        }
    }).encode(),
    headers=hdrs,
    method="POST",
)
check("transcript accepted", st2 == 200, f"status={st2}")

# Give the debounce + editor a moment, then end the call to flush immediately.
st3, _ = fetch(
    "http://127.0.0.1:3106/api/voice",
    data=json.dumps({"message": {"type": "end-of-call-report", "call": {"id": "verify-listen"}, "artifact": {"messages": []}}}).encode(),
    headers=hdrs,
    method="POST",
)
check("end report 200", st3 == 200, f"status={st3}")

import subprocess
import time
time.sleep(16)
st4, raw4 = fetch("http://127.0.0.1:3106/api/voice", headers={"x-vapi-secret": secret}, method="GET")
try:
    view = json.loads(raw4.decode())
except Exception:
    view = {}
check("status get 200", st4 == 200, f"status={st4}")
event_types = {e.get("type") for e in view.get("events") or []}
check("flush ran", bool(event_types & {"published", "idle", "error"}), f"types={sorted(event_types)}")

live = json.loads(about.read_text())
new_heading = ((live.get("documents") or {}).get("about") or {}).get("heading") or ""
changed = new_heading != orig_heading
check(
    "editor applied conversation or left copy alone",
    "published" in event_types or "idle" in event_types,
)

if changed:
    restore = subprocess.run(
        [
            "node",
            "--env-file=/home/james/loopperiodization/server/.env",
            "/home/james/loopperiodization/server/scripts/restore-about-heading.mjs",
            orig_heading,
        ],
        cwd="/home/james/loopperiodization/server",
        capture_output=True,
        text=True,
        timeout=40,
    )
    check("cms restore exit 0", restore.returncode == 0, (restore.stderr or restore.stdout)[-200:])
    restored = json.loads(about.read_text())
    check(
        "reverted about heading",
        ((restored.get("documents") or {}).get("about") or {}).get("heading") == orig_heading,
    )
else:
    check("about heading still original after no-op", new_heading == orig_heading)

page_st, page = fetch("https://loopperiodization.com/")
html = page.decode("utf-8", "replace")
display = lp.get("LP_VOICE_PHONE_DISPLAY") or ""
digits = "".join(ch for ch in display if ch.isdigit())
check("public site 200", page_st == 200, f"status={page_st}")
check("public chrome has no listen number", (not digits) or digits not in html.replace(" ", "").replace("-", "").replace("(", "").replace(")", ""))
check("public chrome has no access line", "737-1537" not in html)
print("RESULT", "PASS" if ok else "FAIL")
sys.exit(0 if ok else 1)
