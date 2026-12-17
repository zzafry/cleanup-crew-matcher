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
  ORG#<id>        / LIVE#... and FIELD#<token> / FIELD      (old Mission Day rows: feature removed, deleted with the op/org)
Photos: S3 key org/<org_id>/<uuid>.jpg, uploaded and read with short-lived presigned URLs; deleted after 30 days.
SOP originals: S3 key sop/<org_id>/<uuid>.<ext>, the file the SOP sections were read from; kept until the SOP or org is deleted.
"""
import json
import os
import hmac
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
MAX_SOP_FILE = 10_000_000  # bytes: a long SOP PDF; refused by S3 above this (presigned POST policy)
SOP_TYPES = {"pdf": "application/pdf", "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
             "doc": "application/msword", "txt": "text/plain", "md": "text/markdown", "jpg": "image/jpeg", "png": "image/png"}
MAX_PHOTO = 3_000_000  # bytes; S3 itself refuses a bigger upload (presigned POST policy below)


class Forbidden(Exception):
    pass


class BadInput(ValueError):
    pass


class LinkGone(Exception):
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


def item_count(prefix, raw):
    """Volunteers in a roster (rows after the header) or rules in a rule set (numbered lines, else non-empty lines)."""
    data = json.loads(raw or "{}")
    lines = [line for line in str(data.get("text" if prefix == "ROSTER" else "rules") or "").split("\n") if line.strip()]
    if prefix == "ROSTER":
        return max(0, len(lines) - 1)
    return sum(bool(re.match(r"^\s*\d+[.)]", line)) for line in lines) or len(lines)


def list_items(user, m, body):
    prefix = kind_of(body)
    items = query(org_key(m["org_id"]), prefix + "#")
    return {"items": sorted(({"id": i["sk"].split("#", 1)[1], "name": i.get("name", ""), "updated": i.get("updated"),
                              "updated_by": i.get("updated_by"), "status": i.get("status"),
                              **({"count": item_count(prefix, i.get("data"))} if prefix in ("ROSTER", "RULES") else {}),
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
    if prefix == "SOP" and data.get("fileKey") is not None:  # the original file must be this organisation's upload
        check_sop_key(m, data["fileKey"])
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
    if prefix == "OP":  # its team-leader links stop working with it
        drop_mission(m["org_id"], iid)
    if prefix == "SOP" and (file_key := json.loads(item.get("data", "{}")).get("fileKey")):
        _s3.delete_object(Bucket=PHOTOS, Key=file_key)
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
        # A presigned POST, not PUT: S3 checks its policy, so an upload over 3 MB, or not sent as image/jpeg, is refused.
        # (A presigned PUT cannot limit the size: a member could store files of any size.)
        post = _s3.generate_presigned_post(PHOTOS, key, Fields={"Content-Type": "image/jpeg"}, ExpiresIn=600,
                                           Conditions=[{"Content-Type": "image/jpeg"}, ["content-length-range", 1, MAX_PHOTO]])
        out.append({"key": key, "url": post["url"], "fields": post["fields"]})
    return {"uploads": out}


def check_sop_key(m, key):
    if not isinstance(key, str) or not re.match(rf"^sop/{re.escape(m['org_id'])}/[a-f0-9]{{32}}\.({'|'.join(SOP_TYPES)})$", key):
        raise Forbidden


def sop_file_upload(user, m, body):
    """A presigned POST for the SOP's original file (the Figma 'Original PDF' view and download)."""
    ext = str(body.get("ext") or "").lower()
    if ext not in SOP_TYPES:
        raise BadInput(f"'ext' must be one of: {', '.join(SOP_TYPES)}.")
    key = f"sop/{m['org_id']}/{uuid.uuid4().hex}.{ext}"
    post = _s3.generate_presigned_post(PHOTOS, key, Fields={"Content-Type": SOP_TYPES[ext]}, ExpiresIn=600,
                                       Conditions=[{"Content-Type": SOP_TYPES[ext]}, ["content-length-range", 1, MAX_SOP_FILE]])
    return {"key": key, "url": post["url"], "fields": post["fields"]}


def sop_file_url(user, m, body):
    key = body.get("key")
    check_sop_key(m, key)
    name = re.sub(r"[^\w. -]", "", str(body.get("name") or "safety-sop"))[:80] or "safety-sop"
    disposition = f'{"attachment" if body.get("download") else "inline"}; filename="{name}"'
    return {"url": _s3.generate_presigned_url("get_object", Params={"Bucket": PHOTOS, "Key": key, "ResponseContentDisposition": disposition}, ExpiresIn=3600)}


def photo_urls(user, m, body):
    keys = body.get("keys")
    if not isinstance(keys, list) or len(keys) > 10:
        raise BadInput("'keys' must list at most 10 photos.")
    for k in keys:
        check_photo_key(m, k)
    return {"urls": {k: _s3.generate_presigned_url("get_object", Params={"Bucket": PHOTOS, "Key": k}, ExpiresIn=3600) for k in keys}}


# ---------- delete everything (PDPA) ----------

# Mission Day was removed; its rows (LIVE#, FIELD#) from before are still cleaned up with their operation or org.
def drop_mission(org_id, op_id):
    for r in query(org_key(org_id), f"LIVE#{op_id}#"):
        _table.delete_item(Key={"pk": f"FIELD#{r['token']}", "sk": "FIELD"})
        _table.delete_item(Key={"pk": r["pk"], "sk": r["sk"]})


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
            elif i["sk"].startswith("LIVE#"):  # an old Mission Day record (feature removed)
                batch.delete_item(Key={"pk": f"FIELD#{i['token']}", "sk": "FIELD"})
            elif i["sk"] == "LINK":  # an old volunteer sign-up link (feature removed): delete its lookup row too
                batch.delete_item(Key={"pk": f"SIGNUP#{i['token']}", "sk": "LINK"})
    paginator = _s3.get_paginator("list_objects_v2")
    for prefix in (f"org/{org_id}/", f"sop/{org_id}/"):  # photos and SOP originals
        for page in paginator.paginate(Bucket=PHOTOS, Prefix=prefix):
            objs = [{"Key": o["Key"]} for o in page.get("Contents", [])]
            if objs:
                _s3.delete_objects(Bucket=PHOTOS, Delete={"Objects": objs})
    return {"deleted": org_id}


NO_ORG = {"me": me, "create_org": create_org, "join": join}
WITH_ORG = {"members": members, "invite": invite, "remove_member": remove_member, "list": list_items, "get": get_item,
            "save": save_item, "delete": delete_item, "audit": audit_log, "photo_upload": photo_upload,
            "photo_urls": photo_urls, "delete_org": delete_org,
            "sop_file_upload": sop_file_upload, "sop_file_url": sop_file_url}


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
