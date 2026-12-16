"""Cleanup Crew Matcher backend: one Lambda that routes on body["task"] and calls Amazon Bedrock (Converse API).

System prompts are the PartyRock widget prompts (docs/partyrock-prompts.md), with @Widget references
replaced by labelled sections in the user message. Every task except chat answers by filling a forced
tool (Converse toolConfig), so the page gets JSON it can render as cards, badges and tick-boxes.
"""
import base64
import binascii
import decimal
import json
import os

import boto3
from botocore.config import Config

import pii
from prompts import BRIEFINGS, CHAT, CREW_PLAN, JOB_CARDS, SAFETY

MODEL_ID = os.environ["MODEL_ID"]
ALLOWED_ORIGIN = os.environ["ALLOWED_ORIGIN"]
GUARDRAIL_ID = os.environ.get("GUARDRAIL_ID", "")
GUARDRAIL_VERSION = os.environ.get("GUARDRAIL_VERSION", "DRAFT")
# API Gateway cuts every request at 29 s and the Lambda at 25 s: give up on Bedrock first so the user sees a real error.
bedrock = boto3.client("bedrock-runtime", config=Config(connect_timeout=3, read_timeout=22, retries={"max_attempts": 1}))


def guardrail_config():
    if not GUARDRAIL_ID:
        return {}
    return {"guardrailConfig": {"guardrailIdentifier": GUARDRAIL_ID, "guardrailVersion": GUARDRAIL_VERSION or "DRAFT"}}


def _err_label(e):
    code = ((getattr(e, "response", None) or {}).get("Error") or {}).get("Code")
    return f"{type(e).__name__}({code})" if code else type(e).__name__

MAX_IMAGES = 4
# Photo limits, so a scripted caller cannot make one request cost more than a normal one. The page sends ~200 KB JPEGs.
MAX_PHOTO = 3_000_000  # bytes per photo
MAX_SIDE = 8000  # pixels per side: Bedrock's own limit, refused here with a clear message instead of a vague AI error
MAX_TEXT = 40_000
MAX_CHAT_TURNS = 21
# Haiku drifts into Indonesian for "Malay" (rusak, kondisi); Malaysian readers notice, so spell out the variety.
LANGUAGES = {"English": "English", "Malay": ("Malaysian Malay (Bahasa Melayu as used in Malaysia, with Malaysian spelling and words: "
                                             "rosak, keadaan, bersepah, elektrik, sukarelawan; never Indonesian words such as rusak, kondisi, berserakan, listrik, relawan)")}

FIELDS = {
    "notes": "House notes",
    "rules": "Crew rules",
    "roster": "Volunteer roster",
    "job_cards": "Job cards",
    "safety": "Safety hand-offs",
    "crew_plan": "Crew plan",
}

S, B = {"type": "string"}, {"type": "boolean"}


def obj(required, **props):
    return {"type": "object", "properties": props, "required": required}


def arr(items):
    return {"type": "array", "items": items}


def enum(*values):
    return {"type": "string", "enum": list(values)}


# Output forms. Enum values stay in English in every language; the page translates them.
SCHEMAS = {
    "job_cards": obj(["houses"], houses=arr(obj(
        ["house_id", "area", "photo", "seen_in_photo", "from_notes", "tasks", "tools", "crew_size_hours", "bulky_waste", "priority", "priority_reason"],
        house_id=S, area=S, photo={**S, "description": "photo file name matched to this house, or 'unclear'"},
        seen_in_photo=S, from_notes=S, tasks=arr(S), tools=arr(S),
        crew_size_hours={**S, "description": "estimate with a one-line reason"},
        bulky_waste={**S, "description": "'No', or 'Yes: items; a lorry or van may be needed'"},
        priority=enum("High", "Medium", "Low"), priority_reason=S))),
    "safety": obj(["hazards", "no_hazard_seen"], hazards=arr(obj(
        ["house_id", "category", "certainty", "seen_or_reported", "why_it_matters", "hand_off_to"],
        house_id=S, category=enum("electrical", "structural", "gas", "health"), certainty=enum("possible", "reported"),
        seen_or_reported=S, why_it_matters=S, hand_off_to=S)), no_hazard_seen=arr(S)),
    "crew_plan": obj(["volunteer_checks", "crews", "not_assigned", "gaps"], volunteer_checks=arr(obj(
        ["id", "name", "reason", "can_be_assigned", "counts_as"],
        id=S, name=S, reason={**S, "description": "check each rule first; compare dates explicitly"},
        can_be_assigned=B, counts_as=arr(enum("team leader", "first aider", "electrician", "driver")))),
        crews=arr(obj(
        ["crew", "house_id", "day", "members", "transport", "rule_checks", "status", "missing"],
        crew=S, house_id=S, day=S,
        members=arr(obj(["id", "name", "role"], id=S, name=S, role=S)),
        transport=S,
        rule_checks=arr(obj(["rule", "note", "pass"], rule={**S, "description": "R1, R2, ..."}, note=S, **{"pass": B})),
        status={**enum("ready", "not_ready"), "description": "ready only if every rule check passed"},
        missing={**S, "description": "what is missing if not_ready, else empty"})),
        not_assigned=arr(obj(["id", "name", "reason"], id=S, name=S, reason=S, question=S)),
        gaps=arr(obj(["house_id", "what_is_needed"], house_id=S, what_is_needed=S))),
    "briefings": obj(["briefings"], briefings=arr(obj(["crew", "house_id", "message"], crew=S, house_id=S, message=S))),
}
TOOL_NAMES = {"job_cards": "job_cards", "safety": "safety_handoffs", "crew_plan": "crew_plan", "briefings": "briefings"}

# task: (system prompt, input fields, uses photos, max output tokens)
TASKS = {
    "job_cards": (JOB_CARDS, ["notes"], True, 3000),
    "safety": (SAFETY, ["notes", "rules"], True, 2000),
    "crew_plan": (CREW_PLAN, ["job_cards", "safety", "roster", "rules"], False, 5000),
    "briefings": (BRIEFINGS, ["crew_plan", "job_cards", "safety", "notes"], False, 2000),
    "chat": (CHAT, ["crew_plan", "job_cards", "safety", "roster", "rules"], False, 800),
}


class BadRequest(ValueError):
    pass


def text_field(body, key, required=True):
    raw = body.get(key)
    value = "" if raw is None else raw
    if not isinstance(value, str):
        raise BadRequest(f"'{key}' must be text.")
    if len(value) > MAX_TEXT:
        raise BadRequest(f"'{key}' is too long (maximum {MAX_TEXT:,} characters).")
    if required and not value.strip():
        raise BadRequest(f"'{key}' cannot be empty.")
    return value.strip() or "(empty)"


def image_info(data):
    """(format, width, height) of a JPEG, PNG, GIF or WebP image, read from its own header bytes (not its file name),
    or None if it is not one of those or its size cannot be read. These four are the formats Bedrock accepts."""
    try:
        if data[:8] == b"\x89PNG\r\n\x1a\n" and data[12:16] == b"IHDR":
            return "png", int.from_bytes(data[16:20], "big"), int.from_bytes(data[20:24], "big")
        if data[:6] in (b"GIF87a", b"GIF89a"):
            return "gif", int.from_bytes(data[6:8], "little"), int.from_bytes(data[8:10], "little")
        if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
            chunk = data[12:16]
            if chunk == b"VP8X":  # extended: 24-bit width-1 and height-1
                return "webp", 1 + int.from_bytes(data[24:27], "little"), 1 + int.from_bytes(data[27:30], "little")
            if chunk == b"VP8L":  # lossless: 14-bit width-1 and height-1, packed
                bits = int.from_bytes(data[21:25], "little")
                return "webp", 1 + (bits & 0x3FFF), 1 + ((bits >> 14) & 0x3FFF)
            if chunk == b"VP8 ":  # lossy: 14-bit width and height after the frame tag
                return "webp", int.from_bytes(data[26:28], "little") & 0x3FFF, int.from_bytes(data[28:30], "little") & 0x3FFF
            return None
        if data[:3] == b"\xff\xd8\xff":  # JPEG: walk the segments to the frame header (SOF), which holds the size
            i = 2
            while i + 4 <= len(data):
                if data[i] != 0xFF:
                    return None
                marker = data[i + 1]
                if marker == 0xFF:  # padding
                    i += 1
                    continue
                if marker in (0x01, *range(0xD0, 0xD9)):  # markers without a length
                    i += 2
                    continue
                if marker in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                    return "jpeg", int.from_bytes(data[i + 7:i + 9], "big"), int.from_bytes(data[i + 5:i + 7], "big")
                if marker in (0xD9, 0xDA):  # end of image or start of scan before any frame header
                    return None
                i += 2 + int.from_bytes(data[i + 2:i + 4], "big")
    except IndexError:
        pass
    return None


def photo_blocks(body):
    photos = body.get("images") or []
    if not isinstance(photos, list) or not 1 <= len(photos) <= MAX_IMAGES:
        raise BadRequest(f"Add 1 to {MAX_IMAGES} house photos.")
    blocks = []
    for photo in photos:
        try:
            name = str(photo["name"])[:100]
            data = base64.b64decode(photo["data"], validate=True)
        except (KeyError, TypeError, binascii.Error):
            raise BadRequest("Each photo needs a name and base64 image data.")
        if len(data) > MAX_PHOTO:
            raise BadRequest(f"'{name}' is larger than 3 MB. Use a smaller photo.")
        info = image_info(data)  # checked here: Bedrock would only fail later with a vague error
        if not info or not all(info[1:]):
            raise BadRequest(f"'{name}' is not a photo we can read. Use a JPEG, PNG, WebP or GIF image, not a PDF or other file.")
        fmt, width, height = info
        if max(width, height) > MAX_SIDE:
            raise BadRequest(f"'{name}' is {width} x {height} pixels. Use a photo of at most {MAX_SIDE} pixels per side.")
        blocks += [{"text": f"Photo file name: {name}"}, {"image": {"format": fmt, "source": {"bytes": data}}}]
    return blocks


def chat_messages(body):
    msgs = body.get("messages")
    if not isinstance(msgs, list) or not msgs or len(msgs) > MAX_CHAT_TURNS or len(msgs) % 2 == 0:
        raise BadRequest(f"'messages' must alternate user/assistant, start and end with user, at most {MAX_CHAT_TURNS} turns.")
    out = []
    for i, m in enumerate(msgs):
        role = "user" if i % 2 == 0 else "assistant"
        content = m.get("content") if isinstance(m, dict) else None
        if not isinstance(m, dict) or m.get("role") != role or not isinstance(content, str):
            raise BadRequest(f"'messages' must alternate user/assistant, start and end with user, at most {MAX_CHAT_TURNS} turns.")
        if not content.strip():
            raise BadRequest("Please enter a message before sending.")
        if len(content) > 4000:
            raise BadRequest("Message is too long. Please keep it under 4,000 characters.")
        out.append({"role": role, "content": [{"text": content}]})
    return out


def build_request(body):
    task = body.get("task")
    if task not in TASKS:
        raise BadRequest(f"'task' must be one of: {', '.join(TASKS)}.")
    language = LANGUAGES.get(body.get("language") or "English")
    if not language:
        raise BadRequest("'language' must be English or Malay.")
    system, fields, uses_photos, max_tokens = TASKS[task]
    if task == "chat" and isinstance(body.get("crew_plan"), str):
        from summary import chat_plan  # drop run details (model, timing) so the chat cannot mistake them for facts
        body = {**body, "crew_plan": chat_plan(body["crew_plan"])}
    data = "\n\n".join(f"## {FIELDS[f]}\n{text_field(body, f, required=(task != 'chat'))}" for f in fields)
    system = f"{system}\n\nWrite all free text in {language}. Keep enum values (High, ready, electrical, ...) exactly as listed."
    if task == "chat":
        import sop as sop_mod  # M6: cite the organisation's SOP; it goes before a cache point, the changing data after
        from summary import crew_summary  # counts and lists by code, so the model does not recount the plan JSON
        settings = body.get("settings") if isinstance(body.get("settings"), dict) else {}
        if counted := crew_summary(body.get("crew_plan"), settings.get("max_crew_size")):
            data = f"## Crew summary\n{counted}\n\n{data}"
        sop = sop_mod.read(body)
        head = f"{system}\n\n{sop_mod.CHAT_CITE}\n\n{sop_mod.as_text(sop)}" if sop else system
        system_blocks = [{"text": head}, {"cachePoint": {"type": "default"}}, {"text": data}] if sop else [{"text": f"{system}\n\n{data}"}]
        messages = chat_messages(body)
    else:
        content = (photo_blocks(body) if uses_photos else []) + [{"text": data}]
        messages = [{"role": "user", "content": content}]
    req = {
        "modelId": MODEL_ID,
        "system": system_blocks if task == "chat" else [{"text": system}],
        "messages": messages,
        "inferenceConfig": {"maxTokens": max_tokens, "temperature": 0.2},
        **guardrail_config(),
    }
    if task in SCHEMAS:
        name = TOOL_NAMES[task]
        req["toolConfig"] = {
            "tools": [{"toolSpec": {"name": name, "description": f"Return the {name.replace('_', ' ')}.", "inputSchema": {"json": SCHEMAS[task]}}}],
            "toolChoice": {"tool": {"name": name}},
        }
    return req


def guard_crew_plan(plan):
    """Safety net independent of the AI: a crew with a volunteer the plan itself marked unassignable is never ready."""
    blocked = {v.get("id") for v in plan.get("volunteer_checks", []) if not v.get("can_be_assigned")}
    for crew in plan.get("crews", []):
        bad = [m.get("id") for m in crew.get("members", []) if m.get("id") in blocked]
        if bad and crew.get("status") == "ready":
            crew["status"] = "not_ready"
            crew["missing"] = f"{', '.join(bad)} cannot be assigned (see volunteer checks). " + (crew.get("missing") or "")
    return plan


def _number(value):
    """DynamoDB returns numbers as Decimal, which json cannot encode."""
    if isinstance(value, decimal.Decimal):
        return int(value) if value == value.to_integral_value() else float(value)
    raise TypeError(f"{type(value).__name__} is not JSON serializable")


def reply(status, payload):
    return {
        "statusCode": status,
        "headers": {"Content-Type": "application/json", "Access-Control-Allow-Origin": ALLOWED_ORIGIN},
        "body": json.dumps(payload, default=_number),
    }


V2_TASKS = ("assess_house", "plan_start", "job_status", "roster_import", "sop_start")  # docs/v2/PLAN.md M2-M6, see v2.py


def worker(event, context):
    """Background crew-plan job (separate Lambda, same code)."""
    import v2
    return v2.worker(event, context)


def handler(event, context):
    body = {}
    try:
        body = json.loads(event.get("body") or "{}")
        if not isinstance(body, dict):
            raise BadRequest("Body must be a JSON object.")
        if event.get("resource") == "/org":  # signed-in organisation data (M4), see org.py
            import org
            return reply(*org.run(event, body))
        hidden = {"pii_masked": n} if (n := pii.mask_body(body)) else {}  # M7: before anything reaches the AI
        if body.get("task") in V2_TASKS:
            import v2  # imported lazily: v2 builds on this module
            return reply(200, {"data": v2.run(body), **hidden})
        req = build_request(body)
        resp = bedrock.converse(**req)
    except pii.GuardrailBlocked as e:
        return reply(200, {"text": str(e)}) if body.get("task") == "chat" else reply(400, {"error": str(e)})
    except (BadRequest, json.JSONDecodeError) as e:
        return reply(400, {"error": str(e)})
    except bedrock.exceptions.ThrottlingException:
        return reply(429, {"error": "The AI is busy. Wait a few seconds and try again."})
    except Exception as e:  # noqa: BLE001 - log the error type, show the user a short message
        print(f"Bedrock error: {_err_label(e)}")
        return reply(502, {"error": "The AI request failed or took too long. Try again with fewer or smaller photos."})
    blocks = resp["output"]["message"]["content"]
    if resp.get("stopReason") == "max_tokens":
        if "toolConfig" in req:  # a cut-off form is unusable
            return reply(502, {"error": "The answer was too long and got cut off. Try fewer houses at once."})
        return reply(200, {"text": "".join(b.get("text", "") for b in blocks) + "\n\n_(Answer was cut short.)_", **hidden})
    if "toolConfig" in req:
        data = next((b["toolUse"]["input"] for b in blocks if "toolUse" in b), None)
        if not isinstance(data, dict):
            if resp.get("stopReason") == "guardrail_intervened":
                return reply(400, {"error": "".join(b.get("text", "") for b in blocks).strip() or pii.BLOCKED_MSG})
            print(f"No tool output: task={body.get('task')} stopReason={resp.get('stopReason')} blocks={len(blocks)}")
            return reply(502, {"error": "The AI did not return the expected form. Please try again."})
        return reply(200, {"data": guard_crew_plan(data) if body["task"] == "crew_plan" else data, **hidden})
    text = "".join(b.get("text", "") for b in blocks)
    if not text.strip() and resp.get("stopReason") == "guardrail_intervened":
        text = pii.BLOCKED_MSG
    return reply(200, {"text": text, **hidden})
