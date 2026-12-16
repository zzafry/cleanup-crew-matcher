"""v2 tasks (docs/v2/PLAN.md M2 + M3): one house assessed per call, crew plan as a background job.

Flow: assess_house (sync, per house) -> plan_start (returns job_id, runs `worker` async) -> job_status (poll).
Worker: roster facts extracted by the AI -> hard rules checked by code (engine.py) -> crews proposed by
Sonnet 5.5 via the program gateway (fallback Haiku 4.5) -> every crew re-checked by code.
"""
import base64
import binascii
import io
import json
import os
import re
import time
import urllib.error
import urllib.request
import uuid

import boto3
from botocore.auth import SigV4Auth
from botocore.awsrequest import AWSRequest
from botocore.config import Config

import engine
import sop as sop_mod
from app import LANGUAGES, MODEL_ID, BadRequest, arr, bedrock, enum, obj, photo_blocks, S, B, text_field

TABLE = os.environ.get("TABLE", "")
WORKER = os.environ.get("WORKER_FUNCTION", "")
GATEWAY_URL = os.environ.get("GATEWAY_URL", "")
PLAN_MODEL = os.environ.get("PLAN_MODEL", "none").replace("none", "")  # e.g. "sonnet-5.5"; "none" = Haiku 4.5 only
MAX_HOUSES = 10
_table = boto3.resource("dynamodb").Table(TABLE) if TABLE else None
_lambda = boto3.client("lambda") if WORKER else None
PHOTOS = os.environ.get("PHOTO_BUCKET", "")
_s3 = boto3.client("s3") if PHOTOS else None
# The background worker may wait much longer than a page request (Lambda timeout 300 s).
_bedrock_slow = boto3.client("bedrock-runtime", config=Config(connect_timeout=3, read_timeout=150, retries={"max_attempts": 2}))

ASSESS = obj(
    ["house_id", "area", "photo", "seen_in_photo", "from_notes", "tasks", "tools", "crew_size_hours", "bulky_waste", "bulky_items",
     "priority", "priority_reason", "hazards"],
    house_id=S, area=S, photo={**S, "description": "photo file name, or 'unclear' if it does not match the notes"},
    seen_in_photo=S, from_notes=S, tasks=arr(S), tools=arr(S),
    crew_size_hours={**S, "description": "estimate with a one-line reason"},
    bulky_waste=B, bulky_items=S, priority=enum("High", "Medium", "Low"), priority_reason=S,
    hazards=arr(obj(["category", "certainty", "seen_or_reported", "why_it_matters", "hand_off_to", "sop_section", "sop_quote"],
                    category=enum("electrical", "structural", "gas", "health"), certainty=enum("possible", "reported"),
                    seen_or_reported=S, why_it_matters=S, hand_off_to=S,
                    sop_section={**S, "description": "SOP section id that covers this hazard, or empty"},
                    sop_quote={**S, "description": "short exact quote from that SOP section, or empty"})))

ASSESS_PROMPT = """You help a flood-relief coordinator plan post-flood clean-up. You get ONE house: its photo and its notes.
Write a job card and list its hazards.
Job card: SEEN IN PHOTO only what is clearly visible ('unclear' otherwise; never guess behind walls, under floors or inside appliances);
FROM NOTES what the notes add; TASKS for general volunteers only (nothing touching wiring, switches, sockets, appliance insides, gas or
structural repairs); TOOLS; CREW SIZE AND HOURS as an estimate; BULKY WASTE (true if furniture, mattresses or similar must be hauled away);
PRIORITY High/Medium/Low with a reason (babies, elderly, disabled residents raise priority).
Hazards volunteers must not handle: electrical (sockets, wiring, switchboards, flooded appliances, power status), structural (cracks,
sagging or stained ceilings, leaning walls, rotten or damaged floors, old wooden houses on stilts), gas (cylinders, stoves), health
(rotting food, standing water, sharp debris). List a hazard ONLY when the photo or notes show a concrete sign of it at this house;
do not list generic risks that every flooded house has. Write 'possible' unless the notes state it. Never say a house is safe. Never give repair
instructions. HAND OFF TO follows the crew rules (for example a licensed electrician, the coordinator, the authorities).
Use only the photo, notes and rules. Never invent residents, damage or details. Answer by calling the assess_house tool."""

# Safety floor independent of the AI: notes text (or an instruction planted in it) can talk the model into leaving a hazard
# out, and then engine.guard_plan never sees it. Code re-adds any hazard type the notes name. English and Malaysian Malay.
HAZARD_WORDS = {
    "electrical": r"wir(?:e|es|ing)|sockets?|plugs?|switch(?:es|board)?|fuse ?box|fuses?|electric\w*|power|meter box|"
                  r"appliances?|washing machines?|fridges?|refrigerators?|freezers?|water heaters?|"
                  r"elektrik|soket|suis|pendawaian|wayar|fius|papan suis|peti sejuk|mesin basuh|pemanas air",
    "structural": r"crack\w*|sagg\w*|bulg\w*|leaning|tilt\w*|collaps\w*|cave[sd]? in|rott\w*|termites?|stilts?|"
                  r"retak\w*|condong|senget|runtuh|reput|anai-anai|mendap|bertiang|rumah panggung",
    "gas": r"gas|lpg|cylinders?|tong gas|dapur gas|tabung gas",
}
NEGATION = re.compile(r"\b(?:no|not|without|never|tiada|tidak|tak|bukan|tanpa)\b(?:\W+\w+)?\W*$", re.I)
FLOOR_TEXT = {
    "English": ("Notes mention '{}'", "Added by the safety check: the notes name this hazard. Confirm on arrival.", "Team leader or coordinator"),
    "Malay": ("Nota menyebut '{}'", "Ditambah oleh semakan keselamatan: nota menyebut bahaya ini. Sahkan semasa tiba.", "Ketua pasukan atau penyelaras"),
}


def hazard_floor(notes, hazards, language="English"):
    """Add a 'reported' hazard for each hazard type the notes name but the AI left out. A word right after 'no'/'tiada'
    ('no cracks seen') does not count, but any other mention of the same type still does."""
    have = {h.get("category") for h in hazards}
    seen, why, who = FLOOR_TEXT["Malay" if language.startswith("Malaysian") else "English"]
    for category, words in HAZARD_WORDS.items():
        if category in have:
            continue
        hit = next((m for m in re.finditer(rf"\b(?:{words})\b", notes, re.I) if not NEGATION.search(notes[:m.start()])), None)
        if hit:
            hazards.append({"category": category, "certainty": "reported", "seen_or_reported": seen.format(hit.group(0)),
                            "why_it_matters": why, "hand_off_to": who, "sop_section": "", "sop_quote": "", "added_by": "code"})
    return hazards


CERT = obj(["role", "text", "expires_on", "precision", "expired_stated"],
           role=enum("first aider", "electrician"), text=S,
           expires_on={**S, "description": "YYYY-MM-DD; for 'until 2027' use 2027-01-01, for 'until Nov 2026' use 2026-11-01; empty if unknown"},
           precision=enum("day", "month", "year", "unknown"), expired_stated=B)
ROSTER = obj(["volunteers"], volunteers=arr(obj(
    ["id", "name", "age_text", "age", "age_exact", "roles", "certificates", "vehicle", "free_seats", "availability_text",
     "available_for_session", "lives_in"],
    id=S, name=S, age_text=S, age={"type": ["integer", "null"]}, age_exact=B,
    roles=arr(enum("team leader", "first aider", "electrician", "driver", "cleaner", "other")),
    certificates=arr(CERT), vehicle=enum("none", "motorbike", "bicycle", "car", "van", "lorry"),
    free_seats={"type": ["integer", "null"]}, availability_text=S,
    available_for_session=enum("yes", "no", "unclear"), lives_in=S)))

ROSTER_PROMPT = """Extract every volunteer from the roster exactly as written. Do not judge eligibility; only record facts.
- age: the number if one is given (for '18+' use 18 and age_exact false); null if blank. age_exact false unless a plain number is given.
- roles: only what the roster says. 'team leader' only if the roster says team leader. A student, trainee or unlicensed person is not an electrician.
- certificates: one per first-aid certificate or electrician licence, with the expiry as written. expired_stated true if the roster says expired.
  A 'qualified' claim without a stated licence or expiry is a certificate with precision 'unknown'.
- vehicle: their own transport. free_seats only if the roster gives a number.
- available_for_session: compare their availability with the session below (weekday, date and hours).
  'yes' if it covers the whole session (for a Sunday 08:00-12:00 session: "Sun 8am-12pm", "Sat, Sun", "Sunday" are yes);
  'no' if it clearly does not ("Sun after 2pm only", "Sat only", "Sun only" on a Saturday); 'unclear' only if it is blank or truly ambiguous.
Answer by calling the roster tool."""

# M5: any roster file or a photo of a paper list -> rows in our roster columns (copied, not judged).
COLUMNS = ["id", "name", "age", "role_or_skills", "certificate_or_licence", "transport", "free_seats", "available", "lives_in"]
# named fields, not a list of cells: a skipped empty cell would shift every later value into the wrong column
IMPORT = obj(["rows", "unclear_rows"], rows=arr(obj(COLUMNS, **{c: S for c in COLUMNS})), unclear_rows=arr({"type": "integer"}))
IMPORT_PROMPT = f"""Copy every volunteer in this roster (a file, a table, or a photo of a printed or handwritten list) into rows.
Each row has these fields: {", ".join(COLUMNS)}.
- Copy what is written. Do not translate, judge, correct or guess. Use "" for a field the roster does not give.
- id: the roster's own volunteer id if it has one (e.g. W01, V-12); a plain row number (Bil, No.) is not an id, use "".
- Malay headers: nama=name, umur=age, kemahiran/peranan/tugas=role_or_skills, sijil/lesen=certificate_or_licence,
  kenderaan/pengangkutan=transport, tempat duduk/seat=free_seats, masa/hari/kekosongan=available, kampung/taman/tinggal=lives_in.
- Put other useful details about the person (e.g. "coming with his mother") in brackets in role_or_skills.
- Never copy phone numbers, IC numbers or full addresses; for lives_in keep only the area name.
- unclear_rows: the 1-based numbers of rows where the writing was hard to read.
Answer by calling the roster_rows tool."""
DOC_FORMATS = {"pdf", "csv", "xlsx", "xls", "docx", "doc", "txt", "html", "md"}
IMAGE_FORMATS = {"jpeg", "png", "webp"}
MAX_FILE = 3_500_000  # Bedrock takes up to 4.5 MB per document; the request must stay under Lambda's 6 MB
# Pages the AI reads, per PDF. 3.5 MB holds hundreds of text pages, and every page is paid for: without a limit, one
# request can cost about 30 normal ones. A roster of 40 volunteers fits on 1-2 pages; the SOP message says ~40 pages.
MAX_PDF_PAGES = {"roster": 10, "sop": 40}


def pdf_pages(data):
    """Number of pages in a PDF. pypdf reads the page tree, so compressed PDFs (most modern ones) are counted right."""
    from pypdf import PdfReader  # only needed for PDFs
    from pypdf.errors import PyPdfError
    try:
        reader = PdfReader(io.BytesIO(data))
        if reader.is_encrypted and not reader.decrypt(""):  # an owner-only password still opens with ""
            raise BadRequest("This PDF is protected with a password. Remove the password, or export it again without one.")
        return len(reader.pages)
    except BadRequest:
        raise
    except (PyPdfError, ValueError, KeyError, TypeError, AttributeError, RecursionError):
        raise BadRequest("This PDF could not be read. Export it again, or upload a photo or Word file instead.")


def read_file(body, purpose):
    """The uploaded file (base64) as (format, bytes). purpose ('roster' or 'sop') sets the PDF page limit."""
    f = body.get("file") if isinstance(body.get("file"), dict) else {}
    fmt = str(f.get("format", "")).lower()
    if fmt not in DOC_FORMATS | IMAGE_FORMATS:
        raise BadRequest("Use a CSV, Excel, PDF, Word or text file, or a JPEG/PNG photo.")
    try:
        data = base64.b64decode(f.get("data") or "", validate=True)
    except (TypeError, binascii.Error):
        raise BadRequest("The file could not be read.")
    if not data or len(data) > MAX_FILE:
        raise BadRequest("The file must be smaller than 3.5 MB.")
    # a PDF sent under another name (e.g. "txt") is still a PDF: count its pages too
    if fmt == "pdf" or b"%PDF-" in data[:1024]:
        pages, limit = pdf_pages(data), MAX_PDF_PAGES[purpose]
        if pages > limit:
            raise BadRequest(f"This PDF has {pages} pages. Upload at most {limit} pages: only the pages you need.")
        fmt = "pdf"
    return fmt, data


def file_block(fmt, data, name):
    return ({"image": {"format": fmt, "source": {"bytes": data}}} if fmt in IMAGE_FORMATS
            else {"document": {"format": fmt, "name": name, "source": {"bytes": data}}})


def roster_import(body):
    block = file_block(*read_file(body, "roster"), "roster")
    try:
        out = bedrock_form(IMPORT_PROMPT, [block, {"text": "Copy the roster above."}], "roster_rows", IMPORT, 4000)
    except RuntimeError as e:
        if "cut off" in str(e):
            raise BadRequest("This list is too long to read at once. Split it into files of about 40 volunteers.")
        raise
    rows = [[str(r.get(c) or "").strip() for c in COLUMNS] for r in out.get("rows", []) if isinstance(r, dict)]
    rows = [r for r in rows if any(r)]
    unclear = sorted({n for n in out.get("unclear_rows", []) if isinstance(n, int) and 1 <= n <= len(rows)})
    return {"columns": COLUMNS, "rows": rows, "unclear_rows": unclear}


# Kept small on purpose: the program gateway caps answers at 2048 tokens. Names and the day are filled in by code.
PLAN = obj(["crews", "gaps"], crews=arr(obj(
    ["crew", "house_id", "members", "transport", "status", "missing"],
    crew=S, house_id=S, members=arr(obj(["id", "role"], id=S, role=S)), transport=S,
    status=enum("ready", "not_ready"), missing={**S, "description": "what is missing if not_ready, else empty"})),
    gaps=arr(obj(["house_id", "what_is_needed"], house_id=S, what_is_needed=S)))

PLAN_PROMPT = """Build volunteer crews for flood-hit houses, in priority order.
The volunteer checks below were done by code and are final: use ONLY volunteers marked can_be_assigned, and give a member a role of
team leader, first aider or electrician ONLY if that role is in their counts_as. Never put one person in two crews.
Follow every hard rule and every crew rule. If a house cannot get a crew that meets all rules, mark it not_ready, say exactly what is
missing, and you may list the members you would propose. Houses with possible structural damage are not_ready until checked when the
rules say so. Transport: volunteers without their own transport may only travel beyond the stated distance in a crew member's vehicle
with free seats. Keep every note to 12 words or fewer. Use only the people and facts given; never invent volunteers or qualifications."""

# M9: change an existing plan with one instruction. The AI edits the crews; the code re-checks all of them afterwards.
REPLAN = {**PLAN, "required": ["unavailable", "summary", *PLAN["required"]], "properties": {
    "unavailable": arr({**S, "description": "ids of volunteers the instruction says cannot come or must be removed"}),
    "summary": {**S, "description": "one line: what you changed"}, **PLAN["properties"]}}
REPLAN_PROMPT = """You change an existing volunteer crew plan for flood-hit houses, following the coordinator's instruction.
Change only what the instruction needs and keep every other crew exactly as it is (same crew letter, house and members).
The volunteer checks below were done by code and are final: use ONLY volunteers marked can_be_assigned, and give a member a role of
team leader, first aider or electrician ONLY if that role is in their counts_as. Never put one person in two crews.
If the instruction asks for something that breaks a hard rule or crew rule, do not do it: keep the rule and say so in summary.
Put in unavailable every volunteer the instruction says cannot come or must be taken out. Return every crew, changed or not.
If a house cannot get a crew that meets all rules, mark it not_ready and say exactly what is missing.
Keep every note to 12 words or fewer. Use only the people and facts given; never invent volunteers or qualifications."""
MAX_INSTRUCTION = 500

TASKS = ("assess_house", "plan_start", "job_status")


def as_list(value):
    """The model sometimes returns a list field as one string ("1. Remove mud 2. Mop", "Brooms, gloves"). Always return a list."""
    if isinstance(value, list):
        items = value
    elif isinstance(value, str):
        items = re.split(r"\n|;|,(?![^(]*\))|\s(?=\d+[.)]\s)", value)
    else:
        items = []
    items = [re.sub(r"^\s*(\d+[.)]|[-*•])\s*", "", str(x)).strip() for x in items]
    return [s[0].upper() + s[1:] for s in items if s]


def settings_text(s):
    roles = ", ".join(s.get("required_roles", [])) or "none"
    day = engine.date.fromisoformat(s["date"]).strftime("%A")  # the AI needs the weekday to read "Sun 8am-12pm"
    return (f"Clean-up day: {day} {s['date']}, session {s.get('start', '08:00')}-{s.get('end', '12:00')}. Minimum age {s.get('min_age', 18)}. "
            f"Max crew size {s.get('max_crew_size', 'not set')} including the team leader. Every crew needs: {roles}.")


def bedrock_form(system, content, name, schema, max_tokens, client=bedrock):
    """Haiku 4.5 in our account with a forced tool, so the answer is always a JSON form."""
    resp = client.converse(
        modelId=MODEL_ID, system=[{"text": system}], messages=[{"role": "user", "content": content}],
        inferenceConfig={"maxTokens": max_tokens, "temperature": 0.2},
        toolConfig={"tools": [{"toolSpec": {"name": name, "description": f"Return the {name.replace('_', ' ')}.", "inputSchema": {"json": schema}}}],
                    "toolChoice": {"tool": {"name": name}}})
    if resp.get("stopReason") == "max_tokens":
        raise RuntimeError("answer cut off")
    data = next((b["toolUse"]["input"] for b in resp["output"]["message"]["content"] if "toolUse" in b), None)
    if not isinstance(data, dict):
        raise RuntimeError("no form returned")
    return data


def gateway_json(model, system, text, schema, max_tokens):
    """Program gateway (signed with this Lambda's role). It ignores toolConfig, so ask for JSON in the text and parse it."""
    # Claude 5.x (e.g. sonnet-5.5) keeps adaptive thinking on, and thinking cannot be combined with sampling settings.
    inference_config = {"maxTokens": max_tokens} if "5." in model else {"maxTokens": max_tokens, "temperature": 0.2}
    body = json.dumps({"modelId": model, "stream": False, "system": [{"text": system + "\n\nReply with ONLY one compact JSON object (no spaces or line breaks between tokens) that matches this JSON Schema, no other text:\n" + json.dumps(schema)}],
                       "messages": [{"role": "user", "content": [{"text": text}]}], "inferenceConfig": inference_config}).encode()
    req = AWSRequest(method="POST", url=GATEWAY_URL, data=body, headers={"Content-Type": "application/json"})
    SigV4Auth(boto3.Session().get_credentials().get_frozen_credentials(), "execute-api", os.environ.get("AWS_REGION", "ap-southeast-5")).add_auth(req)
    with urllib.request.urlopen(urllib.request.Request(GATEWAY_URL, data=body, headers=dict(req.headers), method="POST"), timeout=200) as r:
        resp = json.loads(r.read())
    raw = "".join(b.get("text", "") for b in resp["output"]["message"]["content"])
    print(f"Gateway {model}: stop={resp.get('stopReason')} usage={resp.get('usage')} cost={resp.get('costUsd')} chars={len(raw)}")
    if resp.get("stopReason") == "max_tokens":
        raise RuntimeError("answer cut off")
    data = json.loads(raw[raw.index("{"): raw.rindex("}") + 1])
    if not isinstance(data.get("crews"), list):
        raise RuntimeError("JSON without crews")
    return data


def read_settings(body):
    s = body.get("settings")
    if not isinstance(s, dict) or not isinstance(s.get("date"), str):
        raise BadRequest("'settings' must include the clean-up 'date' (YYYY-MM-DD).")
    try:
        engine.date.fromisoformat(s["date"])
    except ValueError:
        raise BadRequest("'settings.date' must be YYYY-MM-DD.")
    s["required_roles"] = [r for r in s.get("required_roles", []) if r in engine.LEADS]
    return s


def assess_house(body, language):
    house_id = str(body.get("house_id") or "").strip()[:40]
    if not house_id:
        raise BadRequest("'house_id' is required.")
    if not body.get("images"):
        text_field(body, "notes", required=True)  # S3: a photo or notes, at least
    sop = sop_mod.read(body)
    content = photo_blocks({"images": body.get("images")}) + [{"text": f"## House {house_id} notes\n{text_field(body, 'notes')}\n\n## Crew rules\n{text_field(body, 'rules')}"}]
    if sop:  # the SOP first, then a cache point: houses 2..10 of an operation reuse it instead of paying for it again
        content = [{"text": f"{sop_mod.CITE}\n\n{sop_mod.as_text(sop)}"}, {"cachePoint": {"type": "default"}}] + content
    data = bedrock_form(f"{ASSESS_PROMPT}\n\nWrite all free text in {language}. Keep enum values exactly as listed.", content, "assess_house", ASSESS, 2500)
    data["house_id"] = house_id
    data["tasks"], data["tools"] = as_list(data.get("tasks")), as_list(data.get("tools"))
    data["hazards"] = [z for z in data.get("hazards", []) if isinstance(z, dict)] if isinstance(data.get("hazards"), list) else []
    sop_mod.verify(data["hazards"], sop)
    hazard_floor(str(body.get("notes") or ""), data["hazards"], language)
    return data


def plan_start(body, language):
    houses = body.get("houses")
    if not isinstance(houses, list) or not 1 <= len(houses) <= MAX_HOUSES:
        raise BadRequest(f"'houses' must list 1 to {MAX_HOUSES} assessed houses.")
    job = {"houses": houses, "roster": text_field(body, "roster", required=True), "rules": text_field(body, "rules"),
           "settings": read_settings(body), "language": language}
    if "replan" in body:
        job["replan"] = read_replan(body["replan"])
    if len(json.dumps(job)) > 200_000:
        raise BadRequest("The operation is too large. Use fewer houses or shorter notes.")
    job_id = uuid.uuid4().hex
    _table.put_item(Item={"pk": f"JOB#{job_id}", "sk": "JOB", "status": "running", "stage": "queued",
                          "expires": int(time.time()) + 86400})
    _lambda.invoke(FunctionName=WORKER, InvocationType="Event", Payload=json.dumps({"job_id": job_id, "job": job}).encode())
    return {"job_id": job_id}


def read_replan(r):
    r = r if isinstance(r, dict) else {}
    instruction, prev = str(r.get("instruction") or "").strip(), r.get("previous")
    if not instruction or len(instruction) > MAX_INSTRUCTION:
        raise BadRequest(f"Write what should change, in {MAX_INSTRUCTION} characters or fewer.")
    if not isinstance(prev, dict) or not all(isinstance(prev.get(k), list) for k in ("volunteer_checks", "crews")):
        raise BadRequest("'replan.previous' must be the current crew plan.")
    return {"instruction": instruction, "previous": prev}


def sop_start(body):
    """M6: copy an SOP into sections in the background (a long SOP takes longer than one API request may)."""
    fmt, data = read_file(body, "sop")
    job_id = uuid.uuid4().hex
    _s3.put_object(Bucket=PHOTOS, Key=f"sop-tmp/{job_id}", Body=data)  # too big for the async payload; deleted by the worker
    _table.put_item(Item={"pk": f"JOB#{job_id}", "sk": "JOB", "status": "running", "stage": "reading", "expires": int(time.time()) + 86400})
    _lambda.invoke(FunctionName=WORKER, InvocationType="Event", Payload=json.dumps({"job_id": job_id, "kind": "sop", "format": fmt}).encode())
    return {"job_id": job_id}


def read_sop_job(job_id, fmt):
    key = f"sop-tmp/{job_id}"
    try:
        data = _s3.get_object(Bucket=PHOTOS, Key=key)["Body"].read()
    finally:
        _s3.delete_object(Bucket=PHOTOS, Key=key)
    try:
        out = bedrock_form(sop_mod.PROMPT, [file_block(fmt, data, "sop"), {"text": "Copy the SOP above."}], "sop", sop_mod.SCHEMA, 16000, _bedrock_slow)
    except RuntimeError as e:
        raise BadRequest("This SOP is too long to read. Upload only its safety sections.") if "cut off" in str(e) else e
    sections = [{k: str(x.get(k) or "").strip() for k in ("id", "title", "text")} for x in out.get("sections", []) if isinstance(x, dict)]
    return sop_mod.read({"sop": {"title": out.get("title"), "sections": [x for x in sections if x["text"] or x["title"]]}})


def job_status(body):
    job_id = str(body.get("job_id") or "")
    if not job_id.isalnum() or len(job_id) != 32:
        raise BadRequest("'job_id' is not valid.")
    item = _table.get_item(Key={"pk": f"JOB#{job_id}", "sk": "JOB"}).get("Item")
    if not item:
        raise BadRequest("Job not found (jobs expire after one day).")
    out = {"status": item["status"], "stage": item.get("stage")}
    if item.get("result"):
        out["result"] = json.loads(item["result"])
    if item.get("error"):
        out["error"] = item["error"]
    return out


def run(body):
    """Dispatch a v2 task. Returns the payload for {"data": ...}."""
    language = LANGUAGES.get(body.get("language") or "English")
    if not language:
        raise BadRequest("'language' must be English or Malay.")
    task = body["task"]
    if task == "assess_house":
        return assess_house(body, language)
    if task == "plan_start":
        return plan_start(body, language)
    if task == "roster_import":
        return roster_import(body)
    if task == "sop_start":
        return sop_start(body)
    return job_status(body)


def _stage(job_id, stage, **extra):
    names = {"#s": "stage", **{f"#{k}": k for k in extra}}
    values = {":s": stage, **{f":{k}": v for k, v in extra.items()}}
    _table.update_item(Key={"pk": f"JOB#{job_id}", "sk": "JOB"},
                       UpdateExpression="SET " + ", ".join(f"#{k} = :{k}" for k in ["s", *extra]),
                       ExpressionAttributeNames=names, ExpressionAttributeValues=values)


def build_plan(job, on_stage=lambda stage: None):
    """The whole crew-plan pipeline. Pure apart from the AI calls, so tests can fake those."""
    s, lang, replan = job["settings"], job["language"], job.get("replan")
    if replan:  # the roster was already checked for the current plan: reuse those checks
        prev = replan["previous"]
        checks, duplicates = json.loads(json.dumps(prev["volunteer_checks"])), prev.get("possible_duplicates", [])
    else:
        on_stage("roster")
        roster = bedrock_form(f"{ROSTER_PROMPT}\n\n{settings_text(s)}", [{"text": job["roster"]}], "roster", ROSTER, 6000, _bedrock_slow)
        volunteers = roster.get("volunteers", [])
        checks = [engine.check_volunteer(v, s) for v in volunteers]
        duplicates = engine.possible_duplicates(volunteers)

    on_stage("plan")
    houses = {h.get("house_id"): {"hazards": {z.get("category") for z in h.get("hazards", [])}, "bulky": bool(h.get("bulky_waste"))}
              for h in job["houses"]}
    summary = [{k: h.get(k) for k in ("house_id", "area", "priority", "priority_reason", "tasks", "bulky_waste", "bulky_items", "hazards", "crew_size_hours")}
               for h in job["houses"]]
    text = (f"## Hard rules\n{settings_text(s)}\n\n## Crew rules\n{job['rules']}\n\n## Houses\n{json.dumps(summary, ensure_ascii=False)}\n\n"
            f"## Volunteer checks (by code, final)\n{json.dumps(checks, ensure_ascii=False)}")
    prompt, schema, form = PLAN_PROMPT, PLAN, "crew_plan"
    if replan:
        current = [{k: c.get(k) for k in ("crew", "house_id", "members", "transport", "status", "missing")} for c in replan["previous"]["crews"]]
        text += f"\n\n## Current plan\n{json.dumps(current, ensure_ascii=False)}\n\n## Coordinator's instruction\n{replan['instruction']}"
        prompt, schema, form = REPLAN_PROMPT, REPLAN, "new_crew_plan"
    system = f"{prompt}\n\nWrite all free text in {lang}. Keep enum values exactly as listed."
    model, fallback_reason = "Claude Haiku 4.5", None
    plan = None
    if PLAN_MODEL and GATEWAY_URL:
        try:
            plan = gateway_json(PLAN_MODEL, system, text, schema, 2048)
            model = {"sonnet-5.5": "Claude Sonnet 5.5"}.get(PLAN_MODEL, PLAN_MODEL)
        except urllib.error.HTTPError as e:
            fallback_reason = "gateway daily limit reached" if e.code == 429 else f"gateway error {e.code}"
            print(f"Gateway fallback: HTTP {e.code}")
        except Exception as e:  # noqa: BLE001 - any gateway problem falls back to Haiku 4.5
            fallback_reason = f"gateway answer unusable ({type(e).__name__})"
            print(f"Gateway fallback: {e!r}")
    if plan is None:
        plan = bedrock_form(system, [{"text": text}], form, schema, 6000, _bedrock_slow)

    on_stage("checks")
    if replan:
        mark_unavailable(checks, plan.get("unavailable"), replan["instruction"])
    names = {c["id"]: c["name"] for c in checks}
    for crew in plan.get("crews", []):
        crew["day"] = s["date"]
        for m in crew.get("members", []):
            m["name"] = names.get(m.get("id"), m.get("id"))
    plan = engine.guard_plan(plan, checks, houses, s)
    out = {"volunteer_checks": checks, "possible_duplicates": duplicates, "crews": plan["crews"], "gaps": plan.get("gaps", []),
           "model": model, "fallback_reason": fallback_reason}
    if replan:
        before = {(c.get("crew"), c.get("house_id")): ({m.get("id") for m in c.get("members", [])}, c.get("status")) for c in replan["previous"]["crews"]}
        for c in out["crews"]:
            c["changed"] = before.get((c.get("crew"), c.get("house_id"))) != ({m.get("id") for m in c.get("members", [])}, c.get("status"))
        out["replan"] = {"instruction": replan["instruction"], "summary": str(plan.get("summary") or "")[:300]}
    return out


def mark_unavailable(checks, ids, instruction):
    """Volunteers the coordinator took out are held back, so the code checks block them in any crew."""
    ids = {str(i) for i in ids} if isinstance(ids, list) else set()
    for c in checks:
        if c.get("id") in ids and c.get("can_be_assigned"):
            c.update(can_be_assigned=False, needs_question=None, reasons=[f"Taken out by the coordinator: {instruction[:120]}", *c.get("reasons", [])])


def worker(event, context=None):
    job_id = event["job_id"]
    t0 = time.time()
    if event.get("kind") == "sop":
        try:
            _stage(job_id, "done", status="done", result=json.dumps(read_sop_job(job_id, event["format"]), ensure_ascii=False))
        except Exception as e:  # noqa: BLE001
            print(f"SOP job {job_id} failed: {e!r}")
            _stage(job_id, "failed", status="failed", error=str(e) if isinstance(e, BadRequest) else "The SOP could not be read. Please try again.")
        return
    try:
        result = build_plan(event["job"], lambda stage: _stage(job_id, stage))
        result["seconds"] = round(time.time() - t0)
        _stage(job_id, "done", status="done", result=json.dumps(result, ensure_ascii=False))
    except Exception as e:  # noqa: BLE001 - record the failure so the page can show it
        print(f"Job {job_id} failed: {e!r}")
        _stage(job_id, "failed", status="failed", error="The crew plan could not be built. Please try again.")
