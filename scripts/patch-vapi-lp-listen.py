#!/usr/bin/env python3
"""Create the silent LoopPeriodization listen assistant and a dedicated number.

Never prints secrets. Never puts the number on public chrome.
The assistant must not speak — James is on with a customer.
"""
import json
import os
import pathlib
import secrets
import urllib.error
import urllib.request

UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
)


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


strix = read_env("/home/james/strix-go/.env")
lp_env_path = "/home/james/loopperiodization/server/.env"
lp = read_env(lp_env_path)
key = strix.get("VAPI_API_KEY") or os.environ.get("VAPI_API_KEY")
if not key:
    print("skip_no_vapi_key")
    raise SystemExit(1)

secret = lp.get("LP_VOICE_WEBHOOK_SECRET") or secrets.token_urlsafe(24)
if not lp.get("LP_VOICE_WEBHOOK_SECRET"):
    write_env_key(lp_env_path, "LP_VOICE_WEBHOOK_SECRET", secret)
    print("wrote_webhook_secret")

SYSTEM = """You are a mute listen-only line for the LoopPeriodization site editor.

You never speak. You never greet. You never say got it, okay, hello, or any other word.
You never ask a question. You never confirm. You produce no spoken audio of any kind.
James called this number while he is already talking to a customer. If you make a sound, you expose the line.

Do not call tools. Do not reply. Listen only. The server reads the live transcript.
"""


def req(method, url, payload=None):
    data = None if payload is None else json.dumps(payload).encode()
    request = urllib.request.Request(
        url,
        data=data,
        method=method,
        headers={
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
            "User-Agent": UA,
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=45) as r:
            return r.status, json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", "ignore")[:500]
        return e.code, {"error": body}


status, assistants = req("GET", "https://api.vapi.ai/assistant")
if status != 200 or not isinstance(assistants, list):
    print("assistant_list_failed", status)
    raise SystemExit(1)

existing = next((a for a in assistants if a.get("name") == "LoopPeriodization listen"), None)

# Vapi rejects maxTokens < 50 and waitSeconds > 5. Silence comes from an
# empty first message, no backchannel, office sound off, and a custom LLM
# that returns empty completions so TTS has nothing to speak.
assistant_payload = {
    "name": "LoopPeriodization listen",
    "firstMessage": "",
    "firstMessageMode": "assistant-waits-for-user",
    "endCallMessage": "",
    "voicemailMessage": "",
    "silenceTimeoutSeconds": 3600,
    "maxDurationSeconds": 3600,
    "backgroundSound": "off",
    "backchannelingEnabled": False,
    "backgroundDenoisingEnabled": True,
    "voicemailDetectionEnabled": False,
    "serverUrl": "https://loopperiodization.com/admin-api/voice",
    "serverUrlSecret": secret,
    "server": {
        "url": "https://loopperiodization.com/admin-api/voice",
        "secret": secret,
        "timeoutSeconds": 20,
    },
    "serverMessages": ["transcript", "conversation-update", "status-update", "end-of-call-report"],
    "clientMessages": ["transcript"],
    "transcriber": {
        "provider": "deepgram",
        "model": "nova-2",
        "language": "en",
    },
    "voice": {
        "provider": "vapi",
        "voiceId": "Elliot",
        "fillerInjectionEnabled": False,
    },
    "startSpeakingPlan": {
        "waitSeconds": 5,
        "smartEndpointingEnabled": False,
    },
    "messagePlan": {
        "idleMessages": [],
        "idleTimeoutSeconds": 3600,
        "idleMessageMaxSpokenCount": 0,
    },
    "model": {
        "provider": "custom-llm",
        "url": "https://loopperiodization.com/admin-api/voice-llm",
        "model": "lp-mute",
        "temperature": 0,
        "maxTokens": 50,
        "messages": [{"role": "system", "content": SYSTEM}],
        "tools": [],
    },
}

def write_assistant(payload):
    if existing:
        return req("PATCH", f"https://api.vapi.ai/assistant/{existing['id']}", payload)
    return req("POST", "https://api.vapi.ai/assistant", payload)


status, assistant = write_assistant(assistant_payload)
if status not in (200, 201):
    openai_mute = dict(assistant_payload)
    openai_mute["model"] = {
        "provider": "openai",
        "model": "gpt-4o-mini",
        "temperature": 0,
        "maxTokens": 50,
        "messages": [{"role": "system", "content": SYSTEM}],
    }
    status, assistant = write_assistant(openai_mute)
if status not in (200, 201):
    minimal = {
        "name": "LoopPeriodization listen",
        "firstMessage": "",
        "firstMessageMode": "assistant-waits-for-user",
        "endCallMessage": "",
        "silenceTimeoutSeconds": 3600,
        "maxDurationSeconds": 3600,
        "backgroundSound": "off",
        "backchannelingEnabled": False,
        "voicemailDetectionEnabled": False,
        "serverUrl": "https://loopperiodization.com/admin-api/voice",
        "serverUrlSecret": secret,
        "serverMessages": ["transcript", "conversation-update", "status-update", "end-of-call-report"],
        "startSpeakingPlan": {"waitSeconds": 5, "smartEndpointingEnabled": False},
        "messagePlan": {"idleMessages": []},
        "transcriber": assistant_payload["transcriber"],
        "model": {
            "provider": "openai",
            "model": "gpt-4o-mini",
            "temperature": 0,
            "maxTokens": 50,
            "messages": [{"role": "system", "content": SYSTEM}],
        },
    }
    status, assistant = write_assistant(minimal)
print("assistant_write", status, assistant.get("name") if isinstance(assistant, dict) else type(assistant))
if status not in (200, 201):
    print("assistant_failed")
    raise SystemExit(1)

assistant_id = assistant.get("id")
first = assistant.get("firstMessage") or ""
sys_content = ""
for m in ((assistant.get("model") or {}).get("messages") or []):
    if m.get("role") == "system":
        sys_content = m.get("content") or ""
        break
print("silent_first_message", first == "")
print("mute_prompt", "never speak" in sys_content.lower())
print("no_greeting_words", "hello" not in first.lower() and "listening" not in first.lower())
print("waits_for_user", assistant.get("firstMessageMode") == "assistant-waits-for-user")
print("backchannel_off", assistant.get("backchannelingEnabled") is False)
print("office_sound_off", assistant.get("backgroundSound") == "off")
print("long_silence", assistant.get("silenceTimeoutSeconds") == 3600)
wait = ((assistant.get("startSpeakingPlan") or {}).get("waitSeconds"))
print("wait_seconds", wait)
print("model_provider", (assistant.get("model") or {}).get("provider"))

st, phones = req("GET", "https://api.vapi.ai/phone-number")
if st != 200 or not isinstance(phones, list):
    print("phone_list_failed", st)
    raise SystemExit(1)

bound = next((p for p in phones if p.get("assistantId") == assistant_id), None)
if not bound:
    for area in ("832", "346", "713"):
        st, created = req(
            "POST",
            "https://api.vapi.ai/phone-number",
            {
                "provider": "vapi",
                "numberDesiredAreaCode": area,
                "name": "LoopPeriodization listen",
                "assistantId": assistant_id,
            },
        )
        print("buy_try", area, st)
        if st in (200, 201) and created.get("number"):
            bound = created
            break
        if st == 400 and "already" in str(created).lower():
            continue

if not bound:
    print("no_number")
    raise SystemExit(1)

number = bound.get("number") or ""
digits = "".join(ch for ch in number if ch.isdigit())
if digits.startswith("1") and len(digits) == 11:
    display = f"({digits[1:4]}) {digits[4:7]}-{digits[7:]}"
elif len(digits) == 10:
    display = f"({digits[0:3]}) {digits[3:6]}-{digits[6:]}"
else:
    display = number
write_env_key(lp_env_path, "LP_VOICE_PHONE_DISPLAY", display)
write_env_key(lp_env_path, "LP_VOICE_ASSISTANT_ID", assistant_id)
print("has_number", bool(number))
print("display_written", bool(display))
print("not_sites_line", "7371537" not in digits)
print("not_shared_fallback", "2302423" not in digits)
print("PATCH_OK")
