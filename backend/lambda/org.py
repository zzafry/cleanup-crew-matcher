"""Organisation accounts and saved data (docs/v2/PLAN.md M4).

Route: POST /org (Cognito sign-in required). The user's identity (sub, email) comes ONLY from the token that
API Gateway verified; the organisation is looked up from that identity, never taken from the request body.

Table layout (AppTable, single table):
  USER#<sub>      / MEMBER        -> org_id, role          (who belongs where)
  INVITE#<email>  / INVITE        -> org_id, role, code    (pending invitation, claimed with its code)
  ORG#<id>        / META          -> name, created
  ORG#<id>        / USER#<sub>    -> email, role
  ORG#<id>        / INVITE#<email>                          (same invitation, listed per organisation)
  ORG#<id>        / ROSTER#<id> | RULES#<id> | OP#<id>     (saved data)
  ORG#<id>        / AUDIT#<time>#<rand>                    (who did what)
  ORG#<id>        / LINK          -> token                 (M5 volunteer sign-up link)
  SIGNUP#<token>  / LINK          -> org_id                (the link, looked up without sign-in)
  ORG#<id>        / PENDING#<id>  -> form fields, phone    (a volunteer's sign-up, waiting for approval; 30 days)
Photos: S3 key org/<org_id>/<uuid>.jpg, uploaded and read with short-lived presigned URLs; deleted after 30 days.
"""
import json
import os
import csv
import hmac
import io
import re
import secrets
import time
import uuid

import boto3
from boto3.dynamodb.conditions import Key
from botocore.config import Config

TABLE = os.environ.get("TABLE", "")
PHOTOS = os.environ.get("PHOTO_BUCKET", "")
_table = boto3.resource("dynamodb").Table(TABLE) if TABLE else None
_s3 = boto3.client("s3", config=Config(signature_version="s3v4", s3={"addressing_style": "virtual"})) if PHOTOS else None

MAX_ITEM = 350_000  # DynamoDB items are limited to 400 KB
KINDS = {"roster": "ROSTER", "rules": "RULES", "op": "OP", "sop": "SOP"}
ID = re.compile(r"^[a-f0-9]{32}$")


class Forbidden(Exception):
    pass


class BadInput(ValueError):
    pass


def now():
    return int(time.time())


def org_key(org_id):
    return f"ORG#{org_id}"


def membership(sub):
    return _table.get_item(Key={"pk": f"USER#{sub}", "sk": "MEMBER"}).get("Item")


def audit(org_id, user, action, detail=""):
    _table.put_item(Item={"pk": org_key(org_id), "sk": f"AUDIT#{now():012d}#{uuid.uuid4().hex[:6]}",
                          "at": now(), "email": user["email"], "action": action, "detail": str(detail)[:300]})


def query(pk, prefix):
    cond = Key("pk").eq(pk) & Key("sk").begins_with(prefix) if prefix else Key("pk").eq(pk)  # DynamoDB rejects begins_with("")
    items, kwargs = [], {"KeyConditionExpression": cond}
    while True:
        page = _table.query(**kwargs)
        items += page["Items"]
        if "LastEvaluatedKey" not in page:
            return items
        kwargs["ExclusiveStartKey"] = page["LastEvaluatedKey"]


def text(body, key, limit=200, required=True):
    value = body.get(key)
    if not isinstance(value, str) or (required and not value.strip()) or len(value) > limit:
        raise BadInput(f"'{key}' must be text of at most {limit} characters.")
    return value.strip()


def item_id(body):
    value = str(body.get("id") or "")
    if not ID.match(value):
        raise BadInput("'id' is not valid.")
    return value


# ---------- membership ----------

def me(user, body):
    m = membership(user["sub"])
    if not m:
        return {"email": user["email"], "org": None}
    meta = _table.get_item(Key={"pk": org_key(m["org_id"]), "sk": "META"}).get("Item") or {}
    return {"email": user["email"], "role": m["role"], "org": {"id": m["org_id"], "name": meta.get("name", "")}}


def join(user, body):
    """Claim an invitation. Sign-up skips email codes, so the email alone proves nothing: the admin's code does."""
    if membership(user["sub"]):
        raise BadInput("You already belong to an organisation.")
    code = text(body, "code", 20).upper().replace("-", "").replace(" ", "")
    inv = _table.get_item(Key={"pk": f"INVITE#{user['email']}", "sk": "INVITE"}).get("Item")
    if not inv or inv.get("expires", 0) < now() or not hmac.compare_digest(str(inv.get("code", "")), code):
        raise BadInput("This code does not match an invitation for your email address.")
    m = {"pk": f"USER#{user['sub']}", "sk": "MEMBER", "org_id": inv["org_id"], "role": inv["role"]}
    _table.put_item(Item=m)
    _table.put_item(Item={"pk": org_key(inv["org_id"]), "sk": f"USER#{user['sub']}", "email": user["email"], "role": inv["role"], "joined": now()})
    _table.delete_item(Key={"pk": f"INVITE#{user['email']}", "sk": "INVITE"})
    _table.delete_item(Key={"pk": org_key(inv["org_id"]), "sk": f"INVITE#{user['email']}"})
    audit(inv["org_id"], user, "joined", f"accepted invitation as {inv['role']}")
    return me(user, body)


def create_org(user, body):
    if membership(user["sub"]):
        raise BadInput("You already belong to an organisation.")
    if body.get("consent") is not True:
        raise BadInput("Please confirm the data-protection notice.")
    name = text(body, "name", 100)
    org_id = uuid.uuid4().hex
    _table.put_item(Item={"pk": org_key(org_id), "sk": "META", "name": name, "created": now(), "created_by": user["email"]})
    _table.put_item(Item={"pk": org_key(org_id), "sk": f"USER#{user['sub']}", "email": user["email"], "role": "admin", "joined": now()})
    _table.put_item(Item={"pk": f"USER#{user['sub']}", "sk": "MEMBER", "org_id": org_id, "role": "admin"})
    audit(org_id, user, "created organisation", name)
    return {"org": {"id": org_id, "name": name}, "role": "admin"}


# ---------- actions that need a membership ----------

def members(user, m, body):
    users = [{"sub": i["sk"][5:], "email": i["email"], "role": i["role"]} for i in query(org_key(m["org_id"]), "USER#")]
    invites = [{"email": i["sk"][7:], "role": i["role"], "code": i.get("code", "")} for i in query(org_key(m["org_id"]), "INVITE#")] if m["role"] == "admin" else []
    return {"members": users, "invites": invites}


def invite(user, m, body):
    admin_only(m)
    email = text(body, "email", 200).lower()
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
        raise BadInput("Enter a valid email address.")
    other = _table.get_item(Key={"pk": f"INVITE#{email}", "sk": "INVITE"}).get("Item")
    if other and other["org_id"] != m["org_id"]:
        raise BadInput("This email already has an invitation from another organisation.")
    expires = now() + 14 * 86400
    code = "".join(secrets.choice("ABCDEFGHJKMNPQRSTUVWXYZ23456789") for _ in range(8))  # no 0/O, 1/I/L
    _table.put_item(Item={"pk": f"INVITE#{email}", "sk": "INVITE", "org_id": m["org_id"], "role": "coordinator", "expires": expires, "code": code})
    _table.put_item(Item={"pk": org_key(m["org_id"]), "sk": f"INVITE#{email}", "role": "coordinator", "expires": expires, "code": code})
    audit(m["org_id"], user, "invited", email)
    return {"invited": email, "code": code}


def remove_member(user, m, body):
    admin_only(m)
    sub = text(body, "sub", 100)
    if sub == user["sub"]:
        raise BadInput("You cannot remove yourself.")
    target = membership(sub)
    if not target or target["org_id"] != m["org_id"]:
        raise Forbidden()
    _table.delete_item(Key={"pk": f"USER#{sub}", "sk": "MEMBER"})
    _table.delete_item(Key={"pk": org_key(m["org_id"]), "sk": f"USER#{sub}"})
    audit(m["org_id"], user, "removed member", sub)
    return {"removed": sub}


def admin_only(m):
    if m["role"] != "admin":
        raise Forbidden()


def kind_of(body):
    kind = body.get("kind")
    if kind not in KINDS:
        raise BadInput(f"'kind' must be one of: {', '.join(KINDS)}.")
    return KINDS[kind]


def list_items(user, m, body):
    prefix = kind_of(body)
    items = query(org_key(m["org_id"]), prefix + "#")
    return {"items": sorted(({"id": i["sk"].split("#", 1)[1], "name": i.get("name", ""), "updated": i.get("updated"),
                              "updated_by": i.get("updated_by"), "status": i.get("status"),
                              **({"summary": json.loads(i["summary"])} if i.get("summary") else {})} for i in items),
                             key=lambda x: x["updated"] or 0, reverse=True)}


def get_item(user, m, body):
    prefix, iid = kind_of(body), item_id(body)
    item = _table.get_item(Key={"pk": org_key(m["org_id"]), "sk": f"{prefix}#{iid}"}).get("Item")
    if not item:
        raise BadInput("Not found.")
    return {"id": iid, "name": item.get("name", ""), "data": json.loads(item.get("data", "{}")), "updated": item.get("updated")}


def op_summary(data):
    """A few numbers for the dashboard, so the list does not have to load every operation."""
    crews = [c for c in ((data.get("plan") or {}).get("crews") or []) if isinstance(c, dict)]
    date = str((data.get("settings") or {}).get("date", ""))[:10]
    return json.dumps({"date": date if re.match(r"^\d{4}-\d{2}-\d{2}$", date) else "", "houses": len(data.get("houses") or []),
                       "crews": len(crews), "ready": sum(c.get("status") == "ready" for c in crews), "approved": len(data.get("approved") or [])})


def save_item(user, m, body):
    prefix = kind_of(body)
    iid = item_id(body) if body.get("id") else uuid.uuid4().hex
    name = text(body, "name", 120)
    data = body.get("data")
    if not isinstance(data, dict):
        raise BadInput("'data' must be an object.")
    if prefix == "OP":  # photos must be this organisation's uploads
        for h in data.get("houses", []):
            check_photo_key(m, h.get("photoKey"))
    raw = json.dumps(data, ensure_ascii=False)
    if len(raw.encode()) > MAX_ITEM:
        raise BadInput("This is too large to save. Use fewer houses or shorter notes.")
    key = {"pk": org_key(m["org_id"]), "sk": f"{prefix}#{iid}"}
    old = _table.get_item(Key=key).get("Item") or {}
    _table.put_item(Item={**key, "name": name, "data": raw, "updated": now(), "updated_by": user["email"],
                          "status": str(data.get("status", ""))[:20], **({"summary": op_summary(data)} if prefix == "OP" else {})})
    label = {"ROSTER": "roster", "RULES": "rules", "OP": "operation", "SOP": "safety SOP"}[prefix]
    status = str(data.get("status", ""))[:20]
    if not old:
        audit(m["org_id"], user, f"created {label}", name)
    elif prefix != "OP":
        audit(m["org_id"], user, f"updated {label}", name)
    elif old.get("status") != status:  # operations auto-save often: log only real progress
        audit(m["org_id"], user, "operation status", f"{name}: {status}")
    if prefix == "OP":  # the approval trail: record every crew approved or withdrawn
        before = set(json.loads(old.get("data", "{}")).get("approved", []))
        after = set(data.get("approved", []))
        for crew in sorted(after - before):
            audit(m["org_id"], user, "approved crew", f"{name}: {crew}")
        for crew in sorted(before - after):
            audit(m["org_id"], user, "withdrew approval", f"{name}: {crew}")
    return {"id": iid}


def delete_item(user, m, body):
    prefix, iid = kind_of(body), item_id(body)
    key = {"pk": org_key(m["org_id"]), "sk": f"{prefix}#{iid}"}
    item = _table.get_item(Key=key).get("Item")
    if not item:
        raise BadInput("Not found.")
    _table.delete_item(Key=key)
    audit(m["org_id"], user, f"deleted {body['kind']}", item.get("name", ""))
    return {"deleted": iid}


def audit_log(user, m, body):
    items = query(org_key(m["org_id"]), "AUDIT#")
    return {"entries": [{"at": i["at"], "email": i["email"], "action": i["action"], "detail": i.get("detail", "")}
                        for i in sorted(items, key=lambda x: x["sk"], reverse=True)[:100]]}


# ---------- photos ----------

def check_photo_key(m, key):
    if key is not None and not (isinstance(key, str) and re.match(rf"^org/{m['org_id']}/[a-f0-9]{{32}}\.jpg$", key)):
        raise Forbidden()


def photo_upload(user, m, body):
    count = body.get("count", 1)
    if not isinstance(count, int) or not 1 <= count <= 10:
        raise BadInput("'count' must be 1 to 10.")
    out = []
    for _ in range(count):
        key = f"org/{m['org_id']}/{uuid.uuid4().hex}.jpg"
        out.append({"key": key, "url": _s3.generate_presigned_url(
            "put_object", Params={"Bucket": PHOTOS, "Key": key, "ContentType": "image/jpeg"}, ExpiresIn=600)})
    return {"uploads": out}


def photo_urls(user, m, body):
    keys = body.get("keys")
    if not isinstance(keys, list) or len(keys) > 10:
        raise BadInput("'keys' must list at most 10 photos.")
    for k in keys:
        check_photo_key(m, k)
    return {"urls": {k: _s3.generate_presigned_url("get_object", Params={"Bucket": PHOTOS, "Key": k}, ExpiresIn=3600) for k in keys}}


# ---------- delete everything (PDPA) ----------

def delete_org(user, m, body):
    admin_only(m)
    if body.get("confirm") != "DELETE":
        raise BadInput("Type DELETE to confirm.")
    org_id = m["org_id"]
    items = query(org_key(org_id), "")
    with _table.batch_writer() as batch:
        for i in items:
            batch.delete_item(Key={"pk": i["pk"], "sk": i["sk"]})
            if i["sk"].startswith("USER#"):
                batch.delete_item(Key={"pk": i["sk"], "sk": "MEMBER"})
            elif i["sk"].startswith("INVITE#"):
                batch.delete_item(Key={"pk": i["sk"], "sk": "INVITE"})
            elif i["sk"] == "LINK":
                batch.delete_item(Key={"pk": f"SIGNUP#{i['token']}", "sk": "LINK"})
    paginator = _s3.get_paginator("list_objects_v2")
    for page in paginator.paginate(Bucket=PHOTOS, Prefix=f"org/{org_id}/"):
        objs = [{"Key": o["Key"]} for o in page.get("Contents", [])]
        if objs:
            _s3.delete_objects(Bucket=PHOTOS, Delete={"Objects": objs})
    return {"deleted": org_id}


# ---------- M5: volunteer sign-up link ----------

SKILLS = ("team leader (trained)", "first aider", "electrician", "driver", "cleaning", "cooking", "heavy lifting")
TRANSPORT = {"none": "none", "public": "public transport", "motorbike": "motorbike", "car": "own car", "van": "own van", "lorry": "own lorry"}
MAX_PENDING = 200


def signup_link(user, m, body):
    """mode: get (default) | new (create or replace; the old link stops working) | off."""
    mode = body.get("mode", "get")
    key = {"pk": org_key(m["org_id"]), "sk": "LINK"}
    link = _table.get_item(Key=key).get("Item")
    if mode == "get":
        return {"token": link["token"] if link else None}
    if mode not in ("new", "off"):
        raise BadInput("'mode' must be get, new or off.")
    if link:
        _table.delete_item(Key={"pk": f"SIGNUP#{link['token']}", "sk": "LINK"})
        _table.delete_item(Key=key)
    if mode == "off":
        audit(m["org_id"], user, "turned off sign-up link")
        return {"token": None}
    token = secrets.token_urlsafe(16)
    _table.put_item(Item={**key, "token": token})
    _table.put_item(Item={"pk": f"SIGNUP#{token}", "sk": "LINK", "org_id": m["org_id"]})
    audit(m["org_id"], user, "created sign-up link", "the previous link no longer works" if link else "")
    return {"token": token}


def link_org(body):
    token = str(body.get("token") or "")
    link = _table.get_item(Key={"pk": f"SIGNUP#{token}", "sk": "LINK"}).get("Item") if re.match(r"^[\w-]{16,40}$", token) else None
    if not link:
        raise BadInput("This sign-up link is not valid any more. Ask the coordinator for a new one.")
    meta = _table.get_item(Key={"pk": org_key(link["org_id"]), "sk": "META"}).get("Item") or {}
    return link["org_id"], meta.get("name", "")


def signup_form(body):
    """Validate the public form. Returns the fields to keep."""
    f = body.get("form") if isinstance(body.get("form"), dict) else {}
    if f.get("consent") is not True:
        raise BadInput("Please agree to share your details with the coordinator.")
    age = f.get("age")
    if not isinstance(age, int) or isinstance(age, bool) or not 13 <= age <= 100:
        raise BadInput("Enter your age as a number.")
    skills = f.get("skills") or []
    if not isinstance(skills, list) or any(s not in SKILLS for s in skills):
        raise BadInput("Choose skills from the list.")
    if f.get("transport", "none") not in TRANSPORT:
        raise BadInput("Choose how you will travel.")
    seats = f.get("seats", 0)
    if not isinstance(seats, int) or isinstance(seats, bool) or not 0 <= seats <= 20:
        raise BadInput("Free seats must be a number from 0 to 20.")
    phone = text(f, "phone", 20, required=False) if f.get("phone") else ""
    if phone and not re.match(r"^\+?[\d\s-]{7,19}$", phone):
        raise BadInput("Enter a phone number with digits only.")
    return {"name": text(f, "name", 80), "age": age, "skills": skills, "other": text(f, "other", 80, required=False) if f.get("other") else "",
            "certificate": text(f, "certificate", 120, required=False) if f.get("certificate") else "",
            "transport": f.get("transport", "none"), "seats": seats, "available": text(f, "available", 80),
            "area": text(f, "area", 80, required=False) if f.get("area") else "", "phone": phone}


def signup_info(body):
    return {"org": link_org(body)[1]}


def signup_submit(body):
    org_id, name = link_org(body)
    form = signup_form(body)
    if body.get("form", {}).get("website"):  # honeypot field, hidden from people: a bot filled it in
        return {"org": name, "received": True}
    if len(query(org_key(org_id), "PENDING#")) >= MAX_PENDING:
        raise BadInput("This organisation has too many sign-ups waiting. Please contact the coordinator directly.")
    _table.put_item(Item={"pk": org_key(org_id), "sk": f"PENDING#{uuid.uuid4().hex}", **form, "at": now(), "expires": now() + 30 * 86400})
    return {"org": name, "received": True}


def pending(user, m, body):
    return {"items": [{"id": i["sk"][8:], **{k: i.get(k) for k in ("name", "age", "skills", "other", "certificate", "transport", "seats", "available", "area", "phone", "at")}}
                      for i in query(org_key(m["org_id"]), "PENDING#")]}


def roster_row(p):
    """A sign-up as a row in our roster columns (no phone: rosters go to the AI, phone numbers do not)."""
    skills = ", ".join(p.get("skills") or []) + (f" ({p['other']})" if p.get("other") else "")
    return [p["name"], str(p["age"]), skills or "-", p.get("certificate") or "-", TRANSPORT[p.get("transport", "none")],
            str(p.get("seats", 0)), p["available"], p.get("area", "")]


def add_to_roster(text_, row):
    """Append a row to roster CSV text with the next W-number id."""
    rows = list(csv.reader(io.StringIO(text_.strip()))) if text_.strip() else []
    if not rows:
        rows = [["id", "name", "age", "role_or_skills", "certificate_or_licence", "transport", "free_seats", "available", "lives_in"]]
    nums = [int(r[0][1:]) for r in rows[1:] if r and re.match(r"^W\d+$", r[0])]
    new_id = f"W{(max(nums) + 1 if nums else len(rows)):02d}"
    out = io.StringIO()
    csv.writer(out, lineterminator="\n").writerows(rows + [[new_id, *row]])
    return out.getvalue(), new_id


def pending_decide(user, m, body):
    pid = item_id(body)
    key = {"pk": org_key(m["org_id"]), "sk": f"PENDING#{pid}"}
    p = _table.get_item(Key=key).get("Item")
    if not p:
        raise BadInput("This sign-up was already handled.")
    if body.get("decision") == "reject":
        _table.delete_item(Key=key)
        audit(m["org_id"], user, "rejected sign-up", p["name"])
        return {"rejected": pid}
    if body.get("decision") != "approve":
        raise BadInput("'decision' must be approve or reject.")
    rid = str(body.get("roster_id") or "")
    if not ID.match(rid):
        raise BadInput("Choose a saved roster to add this volunteer to.")
    rkey = {"pk": org_key(m["org_id"]), "sk": f"ROSTER#{rid}"}
    roster = _table.get_item(Key=rkey).get("Item")
    if not roster:
        raise BadInput("Not found.")
    data = json.loads(roster.get("data", "{}"))
    data["text"], new_id = add_to_roster(data.get("text", ""), roster_row(p))
    _table.put_item(Item={**roster, "data": json.dumps(data, ensure_ascii=False), "updated": now(), "updated_by": user["email"]})
    _table.delete_item(Key=key)
    audit(m["org_id"], user, "approved sign-up", f"{p['name']} as {new_id} in {roster.get('name', '')}")
    return {"approved": pid, "volunteer_id": new_id}


def public(body):
    """The public sign-up form (no sign-in). Returns (status, payload)."""
    try:
        return 200, {"data": {"signup_info": signup_info, "signup_submit": signup_submit}[body["task"]](body)}
    except BadInput as e:
        return 400, {"error": str(e)}
    except Exception as e:  # noqa: BLE001
        print(f"signup {body.get('task')} failed: {e!r}")
        return 500, {"error": "Sending failed. Please try again."}


NO_ORG = {"me": me, "create_org": create_org, "join": join}
WITH_ORG = {"members": members, "invite": invite, "remove_member": remove_member, "list": list_items, "get": get_item,
            "save": save_item, "delete": delete_item, "audit": audit_log, "photo_upload": photo_upload,
            "photo_urls": photo_urls, "delete_org": delete_org,
            "signup_link": signup_link, "pending": pending, "pending_decide": pending_decide}


def run(event, body):
    """Dispatch an /org action. Returns (status, payload)."""
    claims = ((event.get("requestContext") or {}).get("authorizer") or {}).get("claims") or {}
    if not claims.get("sub") or not claims.get("email"):
        return 401, {"error": "Please sign in."}
    user = {"sub": claims["sub"], "email": claims["email"].lower()}
    action = body.get("action")
    try:
        if action in NO_ORG:
            return 200, {"data": NO_ORG[action](user, body)}
        if action not in WITH_ORG:
            return 400, {"error": f"Unknown action '{action}'."}
        m = membership(user["sub"])
        if not m:
            return 403, {"error": "Create or join an organisation first."}
        return 200, {"data": WITH_ORG[action](user, m, body)}
    except Forbidden:
        return 403, {"error": "You do not have permission to do that."}
    except BadInput as e:
        return 400, {"error": str(e)}
    except Exception as e:  # noqa: BLE001 - log the real error; a data error is not an AI error
        print(f"/org {action} failed: {e!r}")
        return 500, {"error": "Saving or loading failed. Please try again."}
