"""Organisation accounts (M4) with an in-memory table and S3. Focus: one organisation can never reach another's data."""
import decimal
import json
import os
import sys
import unittest
import base64
from unittest import mock

os.environ.update(AWS_DEFAULT_REGION="ap-southeast-5")
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "lambda"))
os.environ.update(MODEL_ID="test-model", ALLOWED_ORIGIN="https://example.cloudfront.net")
import app  # noqa: E402
import org  # noqa: E402


class FakeTable:
    def __init__(self):
        self.items = {}

    def get_item(self, Key):
        item = self.items.get((Key["pk"], Key["sk"]))
        return {"Item": dict(item)} if item else {}

    def put_item(self, Item):  # like DynamoDB, numbers come back as Decimal
        self.items[(Item["pk"], Item["sk"])] = {k: decimal.Decimal(v) if isinstance(v, int) and not isinstance(v, bool) else v for k, v in Item.items()}

    def delete_item(self, Key):
        self.items.pop((Key["pk"], Key["sk"]), None)

    def batch_writer(self):
        return self

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False

    def query(self, KeyConditionExpression, ExclusiveStartKey=None):
        """Evaluate boto3's Key(...) conditions like DynamoDB does, including its refusal of begins_with('')."""
        def parts(cond):
            name = cond.expression_operator
            if name == "AND":
                return parts(cond._values[0]) + parts(cond._values[1])
            return [(name, cond._values[0].name, cond._values[1])]
        pk, prefix = None, ""
        for op, attr, value in parts(KeyConditionExpression):
            if attr == "pk":
                pk = value
            elif op == "begins_with":
                if value == "":
                    raise ValueError("The AttributeValue for a key attribute cannot contain an empty string value. Key: sk")
                prefix = value
        return {"Items": [dict(v) for (p, s), v in sorted(self.items.items()) if p == pk and s.startswith(prefix)]}


class FakeS3:
    def __init__(self):
        self.objects = {"org/o1/" + "a" * 32 + ".jpg", "org/o2/" + "b" * 32 + ".jpg"}
        self.puts = {}

    def generate_presigned_url(self, op, Params, ExpiresIn):
        return f"https://s3.example/{Params['Key']}?{op}"

    def put_object(self, Bucket, Key, Body, ContentType=None):
        self.objects.add(Key)
        self.puts[Key] = {"Body": Body, "ContentType": ContentType}

    def delete_object(self, Bucket, Key):
        self.objects.discard(Key)
        self.puts.pop(Key, None)

    def generate_presigned_post(self, Bucket, Key, Fields, Conditions, ExpiresIn):
        self.post_policy = {"Fields": Fields, "Conditions": Conditions, "ExpiresIn": ExpiresIn}
        return {"url": "https://s3.example/", "fields": {**Fields, "key": Key, "policy": "signed"}}

    def get_paginator(self, name):
        s3 = self
        return mock.Mock(paginate=lambda Bucket, Prefix: [{"Contents": [{"Key": k} for k in s3.objects if k.startswith(Prefix)]}])

    def delete_objects(self, Bucket, Delete):
        for o in Delete["Objects"]:
            self.objects.discard(o["Key"])


def event(sub, email):
    return {"requestContext": {"authorizer": {"claims": {"sub": sub, "email": email}}}}


class OrgCase(unittest.TestCase):
    def setUp(self):
        self.table, self.s3 = FakeTable(), FakeS3()
        for p in (mock.patch.object(org, "_table", self.table), mock.patch.object(org, "_s3", self.s3),
                  mock.patch.object(org, "PHOTOS", "bucket")):
            p.start()
            self.addCleanup(p.stop)

    def call(self, who, action, **body):
        # go through app.reply so every answer is also checked to encode as JSON
        status, payload = org.run(event(*who), {"action": action, **body})
        payload = json.loads(app.reply(status, payload)["body"])
        return status, payload.get("data", payload)

    def make_org(self, who, name):
        status, data = self.call(who, "create_org", name=name, consent=True)
        self.assertEqual(status, 200)
        return data["org"]["id"]

    ALICE, BOB, CARA = ("s-alice", "alice@ngo-a.my"), ("s-bob", "bob@ngo-b.my"), ("s-cara", "cara@ngo-a.my")



class OrgTest(OrgCase):
    def test_sign_in_required(self):
        self.assertEqual(org.run({}, {"action": "me"})[0], 401)

    def test_create_org_needs_consent_and_only_once(self):
        self.assertEqual(self.call(self.ALICE, "create_org", name="NGO A")[0], 400)
        self.make_org(self.ALICE, "NGO A")
        self.assertEqual(self.call(self.ALICE, "create_org", name="Again", consent=True)[0], 400)
        status, me = self.call(self.ALICE, "me")
        self.assertEqual((me["role"], me["org"]["name"]), ("admin", "NGO A"))

    def test_no_org_means_no_data(self):
        self.assertEqual(self.call(self.ALICE, "me")[1]["org"], None)
        self.assertEqual(self.call(self.ALICE, "list", kind="op")[0], 403)

    def test_organisations_are_isolated(self):
        self.make_org(self.ALICE, "NGO A")
        self.make_org(self.BOB, "NGO B")
        _, saved = self.call(self.ALICE, "save", kind="roster", name="Kampung roster", data={"text": "W01,Syafiq"})
        self.assertEqual(self.call(self.BOB, "list", kind="roster")[1]["items"], [])
        self.assertEqual(self.call(self.BOB, "get", kind="roster", id=saved["id"])[0], 400)  # not found in B's org
        self.assertEqual(self.call(self.BOB, "delete", kind="roster", id=saved["id"])[0], 400)
        self.assertEqual(self.call(self.ALICE, "get", kind="roster", id=saved["id"])[1]["data"], {"text": "W01,Syafiq"})
        # the request body cannot choose another organisation
        self.assertEqual(self.call(self.BOB, "list", kind="roster", org_id="anything")[1]["items"], [])

    def test_photo_keys_must_belong_to_the_org(self):
        o1 = self.make_org(self.ALICE, "NGO A")
        mine, theirs = f"org/{o1}/{'c' * 32}.jpg", f"org/other/{'d' * 32}.jpg"
        self.assertEqual(self.call(self.ALICE, "photo_urls", keys=[mine])[0], 200)
        self.assertEqual(self.call(self.ALICE, "photo_urls", keys=[theirs])[0], 403)
        self.assertEqual(self.call(self.ALICE, "save", kind="op", name="Op", data={"houses": [{"photoKey": theirs}]})[0], 403)
        _, up = self.call(self.ALICE, "photo_upload", count=2)
        self.assertTrue(all(u["key"].startswith(f"org/{o1}/") for u in up["uploads"]))

    def test_photo_uploads_are_limited_to_3_mb_jpegs_by_s3(self):
        o1 = self.make_org(self.ALICE, "NGO A")
        _, up = self.call(self.ALICE, "photo_upload", count=1)
        u = up["uploads"][0]
        self.assertEqual((u["url"], u["fields"]["key"], u["fields"]["Content-Type"]), ("https://s3.example/", u["key"], "image/jpeg"))
        policy = org._s3.post_policy
        self.assertIn(["content-length-range", 1, 3_000_000], policy["Conditions"])
        self.assertIn({"Content-Type": "image/jpeg"}, policy["Conditions"])
        self.assertEqual(policy["ExpiresIn"], 600)

    def test_sop_pdf_is_stored_in_its_own_folder_and_returned_as_a_url(self):
        o1 = self.make_org(self.ALICE, "NGO A")
        pdf = b"%PDF-1.7\nfake sop pdf\n"
        status, saved = self.call(self.ALICE, "save", kind="sop", name="Safety SOP", data={"title": "Safety SOP", "sections": []},
                                  pdf=base64.b64encode(pdf).decode(), pdfName="safety-sop.pdf")
        self.assertEqual(status, 200)
        key = f"sop/{o1}/{saved['id']}.pdf"
        self.assertIn(key, self.s3.objects)
        self.assertEqual(self.s3.objects and key in self.s3.objects, True)
        self.assertEqual(self.s3.puts[key], {"Body": pdf, "ContentType": "application/pdf"})
        # another organisation cannot read it
        self.make_org(self.BOB, "NGO B")
        self.assertEqual(self.call(self.BOB, "get", kind="sop", id=saved["id"])[0], 400)
        status, got = self.call(self.ALICE, "get", kind="sop", id=saved["id"])
        self.assertEqual(status, 200)
        self.assertEqual(got["pdfUrl"], f"https://s3.example/{key}?get_object")
        self.assertEqual(got["pdfName"], "safety-sop.pdf")
        # deleting the SOP removes the PDF too
        self.assertEqual(self.call(self.ALICE, "delete", kind="sop", id=saved["id"])[0], 200)
        self.assertNotIn(key, self.s3.objects)

    def test_sop_save_rejects_files_that_are_not_a_small_pdf(self):
        self.make_org(self.ALICE, "NGO A")
        data = {"title": "Safety SOP", "sections": []}
        self.assertEqual(self.call(self.ALICE, "save", kind="sop", name="SOP", data=data, pdf=base64.b64encode(b"not a pdf").decode())[0], 400)
        self.assertEqual(self.call(self.ALICE, "save", kind="sop", name="SOP", data=data, pdf="not-base64!!")[0], 400)
        big = b"%PDF-" + b"0" * (org.MAX_SOP_PDF + 1)
        self.assertEqual(self.call(self.ALICE, "save", kind="sop", name="SOP", data=data, pdf=base64.b64encode(big).decode())[0], 400)
        self.assertEqual(self.s3.objects & {k for k in self.s3.objects if k.startswith("sop/")}, set())

    def test_sop_without_a_new_pdf_keeps_the_old_one_unless_removed(self):
        o1 = self.make_org(self.ALICE, "NGO A")
        data = {"title": "Safety SOP", "sections": []}
        _, saved = self.call(self.ALICE, "save", kind="sop", name="SOP", data=data, pdf=base64.b64encode(b"%PDF-1.7\none").decode(), pdfName="one.pdf")
        key = f"sop/{o1}/{saved['id']}.pdf"
        self.call(self.ALICE, "save", kind="sop", id=saved["id"], name="SOP", data=data)
        self.assertIn(key, self.s3.objects)
        self.call(self.ALICE, "save", kind="sop", id=saved["id"], name="SOP", data=data, pdfRemove=True)
        self.assertNotIn(key, self.s3.objects)
        self.assertNotIn("pdfUrl", self.call(self.ALICE, "get", kind="sop", id=saved["id"])[1])

    def test_delete_org_removes_sop_pdfs(self):
        o1 = self.make_org(self.ALICE, "NGO A")
        key = f"sop/{o1}/{'f' * 32}.pdf"
        self.s3.objects.add(key)
        self.call(self.ALICE, "delete_org", confirm="DELETE")
        self.assertNotIn(key, self.s3.objects)

    def test_only_admins_invite_and_joining_needs_the_code(self):
        o1 = self.make_org(self.ALICE, "NGO A")
        _, inv = self.call(self.ALICE, "invite", email="Cara@ngo-a.my")
        self.assertEqual(self.call(self.CARA, "me")[1]["org"], None)  # the email alone does not join (sign-up skips email codes)
        self.assertEqual(self.call(self.CARA, "join", code="WRONG123")[0], 400)
        self.assertEqual(self.call(self.BOB, "join", code=inv["code"])[0], 400)  # someone else's code
        status, me = self.call(self.CARA, "join", code=inv["code"].lower()[:4] + "-" + inv["code"][4:])
        self.assertEqual((status, me["role"], me["org"]["id"]), (200, "coordinator", o1))
        self.assertEqual(self.call(self.CARA, "join", code=inv["code"])[0], 400)  # used once
        self.assertEqual(self.call(self.CARA, "invite", email="x@y.my")[0], 403)
        self.assertEqual(self.call(self.CARA, "delete_org", confirm="DELETE")[0], 403)
        self.assertEqual(self.call(self.CARA, "remove_member", sub=self.ALICE[0])[0], 403)
        self.assertEqual(self.call(self.ALICE, "members")[1]["invites"], [])

    def test_expired_invite_cannot_be_claimed(self):
        self.make_org(self.ALICE, "NGO A")
        _, inv = self.call(self.ALICE, "invite", email="cara@ngo-a.my")
        with mock.patch.object(org, "now", return_value=org.now() + 15 * 86400):
            self.assertEqual(self.call(self.CARA, "join", code=inv["code"])[0], 400)

    def test_admin_cannot_remove_someone_from_another_org(self):
        self.make_org(self.ALICE, "NGO A")
        self.make_org(self.BOB, "NGO B")
        self.assertEqual(self.call(self.ALICE, "remove_member", sub=self.BOB[0])[0], 403)

    def test_approvals_are_written_to_the_audit_log(self):
        self.make_org(self.ALICE, "NGO A")
        _, op = self.call(self.ALICE, "save", kind="op", name="Banjir Dec", data={"approved": []})
        self.call(self.ALICE, "save", kind="op", id=op["id"], name="Banjir Dec", data={"approved": ["Crew A|B1"]})
        self.call(self.ALICE, "save", kind="op", id=op["id"], name="Banjir Dec", data={"approved": []})
        actions = [e["action"] for e in self.call(self.ALICE, "audit")[1]["entries"]]
        self.assertIn("approved crew", actions)
        self.assertIn("withdrew approval", actions)
        self.call(self.ALICE, "save", kind="op", id=op["id"], name="Banjir Dec", data={"approved": []})  # autosave, no change
        self.call(self.ALICE, "save", kind="op", id=op["id"], name="Banjir Dec", data={"approved": [], "status": "planned"})
        actions = [e["action"] for e in self.call(self.ALICE, "audit")[1]["entries"]]
        self.assertEqual(actions.count("operation status"), 1)  # only the real status change is logged
        self.assertNotIn("updated operation", actions)

    def test_delete_org_removes_everything(self):
        o1 = self.make_org(self.ALICE, "NGO A")
        self.call(self.ALICE, "invite", email="cara@ngo-a.my")
        self.call(self.ALICE, "save", kind="rules", name="Rules", data={})
        self.s3.objects.add(f"org/{o1}/{'e' * 32}.jpg")
        self.assertEqual(self.call(self.ALICE, "delete_org")[0], 400)  # needs the typed confirmation
        self.assertEqual(self.call(self.ALICE, "delete_org", confirm="DELETE")[0], 200)
        self.assertFalse([k for k in self.table.items if o1 in json.dumps(k) or o1 in json.dumps(self.table.items[k])])
        self.assertFalse([k for k in self.s3.objects if k.startswith(f"org/{o1}/")])
        self.assertIn("org/o2/" + "b" * 32 + ".jpg", self.s3.objects)  # other orgs untouched
        self.assertEqual(self.call(self.ALICE, "me")[1]["org"], None)

    def test_lists_with_dates_encode_as_json(self):  # regression: Decimal from DynamoDB broke "list"
        self.make_org(self.ALICE, "NGO A")
        self.call(self.ALICE, "save", kind="op", name="Op", data={})
        status, out = self.call(self.ALICE, "list", kind="op")
        self.assertEqual(status, 200)
        self.assertIsInstance(out["items"][0]["updated"], int)

    def test_operation_list_has_a_summary_for_the_dashboard(self):
        self.make_org(self.ALICE, "NGO A")
        plan = {"crews": [{"status": "ready"}, {"status": "not_ready"}, "junk"]}
        self.call(self.ALICE, "save", kind="op", name="Op", data={"houses": [{}, {}], "settings": {"date": "2026-11-15"}, "plan": plan, "approved": ["A|B1"]})
        self.call(self.ALICE, "save", kind="op", name="Bad date", data={"settings": {"date": "<b>"}})
        items = {i["name"]: i for i in self.call(self.ALICE, "list", kind="op")[1]["items"]}
        self.assertEqual(items["Op"]["summary"], {"date": "2026-11-15", "houses": 2, "crews": 2, "ready": 1, "approved": 1})
        self.assertEqual(items["Bad date"]["summary"]["date"], "")

    def test_unexpected_error_is_a_data_error_not_an_ai_error(self):
        self.make_org(self.ALICE, "NGO A")
        with mock.patch.dict(org.WITH_ORG, {"list": mock.Mock(side_effect=RuntimeError("boom"))}):
            status, out = self.call(self.ALICE, "list", kind="op")
        self.assertEqual(status, 500)
        self.assertIn("Saving or loading", out["error"])

    def test_list_counts_volunteers_and_rules(self):
        self.make_org(self.ALICE, "NGO A")
        self.call(self.ALICE, "save", kind="roster", name="R", data={"text": "id,name,age\nW01,Syafiq,27\nW07,Kavitha,29\n"})
        self.call(self.ALICE, "save", kind="rules", name="S", data={"rules": "Intro line\n1. Age 18+\n2) First aider\n"})
        self.assertEqual(self.call(self.ALICE, "list", kind="roster")[1]["items"][0]["count"], 2)
        self.assertEqual(self.call(self.ALICE, "list", kind="rules")[1]["items"][0]["count"], 2)

    def test_signup_link_removed(self):
        self.make_org(self.ALICE, "NGO A")
        for action in ("signup_link", "pending", "pending_decide"):
            with self.subTest(action=action):
                self.assertEqual(self.call(self.ALICE, action)[0], 400)

    def test_bad_input(self):
        self.make_org(self.ALICE, "NGO A")
        for action, body in [("list", {"kind": "secrets"}), ("get", {"kind": "op", "id": "../x"}), ("save", {"kind": "op", "name": "x", "data": "str"}),
                             ("save", {"kind": "op", "name": "x", "data": {"blob": "x" * 400_000}}), ("invite", {"email": "not-an-email"}), ("nope", {})]:
            with self.subTest(action=action):
                self.assertEqual(self.call(self.ALICE, action, **body)[0], 400)



class MissionCase(OrgCase):
    OP = {"settings": {"date": "2026-12-20", "start": "08:00", "end": "12:00"},
          "houses": [{"id": "B1", "notes": "Call Kak Ton 012-3456789"}, {"id": "B2", "notes": ""}],
          "assessments": {"B1": {"area": "Kitchen", "tasks": ["Shovel mud"], "tools": ["Shovel"],
                                 "hazards": [{"category": "electrical", "seen_or_reported": "Wet switchboard", "sop_section": "3.1"}]}},
          "plan": {"crews": [
              {"crew": "Crew 1", "house_id": "B1", "status": "ready", "members": [{"id": "W01", "name": "Syafiq", "role": "team leader", "phone": "0123456789"}]},
              {"crew": "Crew 2", "house_id": "B2", "status": "ready", "members": [{"id": "W02", "name": "Grace", "role": "first aider"}]},
              {"crew": "Crew 3", "house_id": "B3", "status": "not_ready", "members": []}]},
          "approved": ["Crew 1|B1", "Crew 3|B3"]}

    def start(self, who=None, data=None):
        who = who or self.ALICE
        _, saved = self.call(who, "save", kind="op", name="Op", data=data or self.OP)
        return saved["id"], self.call(who, "mission_start", id=saved["id"])


class MissionDayTest(MissionCase):
    """Mission Day links (task 1): only approved ready crews, private, expiring, and gone with their operation."""

    def test_links_only_for_approved_ready_crews(self):
        self.make_org(self.ALICE, "NGO A")
        _, (status, out) = self.start()
        self.assertEqual(status, 200)
        self.assertEqual(list(out["links"]), ["Crew 1|B1"])  # Crew 2 not approved, Crew 3 not ready
        self.assertRegex(out["links"]["Crew 1|B1"], r"^[a-f0-9]{32}$")

    def test_needs_an_approved_team(self):
        self.make_org(self.ALICE, "NGO A")
        _, (status, out) = self.start(data={**self.OP, "approved": []})
        self.assertEqual((status, out["error"]), (400, "Approve at least one ready team first."))

    def test_link_expires_24_hours_after_the_end_time(self):
        self.make_org(self.ALICE, "NGO A")
        _, (_, out) = self.start()
        end = 1797739200  # 2026-12-20 12:00 Malaysian time
        self.assertEqual(out["expires"], end + 24 * 3600)
        field = self.table.items[(f"FIELD#{out['links']['Crew 1|B1']}", "FIELD")]
        self.assertEqual(int(field["expires"]), end + 24 * 3600)

    def test_pressing_again_keeps_links_and_progress(self):
        self.make_org(self.ALICE, "NGO A")
        op, (_, first) = self.start()
        row = next(k for k in self.table.items if k[1].startswith(f"LIVE#{op}#"))
        self.table.items[row]["status"] = "on_site"
        second = self.call(self.ALICE, "mission_start", id=op)[1]
        self.assertEqual(first["links"], second["links"])
        self.assertEqual(self.call(self.ALICE, "mission_board", id=op)[1]["crews"][0]["status"], "on_site")

    def test_snapshot_has_no_notes_or_phone_numbers(self):
        self.make_org(self.ALICE, "NGO A")
        op, _ = self.start()
        crew = self.call(self.ALICE, "mission_board", id=op)[1]["crews"][0]
        self.assertEqual(crew["snapshot"]["members"], [{"id": "W01", "name": "Syafiq", "role": "team leader"}])
        self.assertEqual(crew["snapshot"]["hazards"][0]["sop_section"], "3.1")
        self.assertNotIn("012", json.dumps(crew))

    def test_other_organisations_cannot_start_or_watch(self):
        self.make_org(self.ALICE, "NGO A")
        self.make_org(self.BOB, "NGO B")
        op, _ = self.start()
        self.assertEqual(self.call(self.BOB, "mission_start", id=op)[0], 400)  # not found in Bob's organisation
        self.assertEqual(self.call(self.BOB, "mission_board", id=op)[1]["crews"], [])

    def test_deleting_the_operation_or_org_kills_the_links(self):
        self.make_org(self.ALICE, "NGO A")
        op, (_, out) = self.start()
        token = out["links"]["Crew 1|B1"]
        self.call(self.ALICE, "delete", kind="op", id=op)
        self.assertNotIn((f"FIELD#{token}", "FIELD"), self.table.items)
        _, (_, out) = self.start()
        self.call(self.ALICE, "delete_org", confirm="DELETE")
        self.assertFalse([k for k in self.table.items if k[0].startswith("FIELD#")])



class FieldLinkTest(MissionCase):
    """The public team-leader page (task 2): reached only through /invoke with the link token."""
    def field(self, task, token, **body):
        out = app.handler({"resource": "/invoke", "body": json.dumps({"task": task, "token": token, **body})}, None)
        return out["statusCode"], json.loads(out["body"]).get("data") or json.loads(out["body"])

    def link(self):
        self.make_org(self.ALICE, "NGO A")
        op, (_, out) = self.start()
        return op, out["links"]["Crew 1|B1"]

    def test_get_shows_own_crew_without_the_token(self):
        _, token = self.link()
        status, crew = self.field("field_get", token)
        self.assertEqual((status, crew["crew_id"], crew["status"]), (200, "Crew 1|B1", "not_started"))
        self.assertNotIn("token", crew)

    def test_unknown_malformed_and_expired_links_look_the_same(self):
        _, token = self.link()
        gone = "This link has expired. Ask your coordinator for a new one."
        self.assertEqual(self.field("field_get", "f" * 32), (404, {"error": gone}))
        self.assertEqual(self.field("field_get", "not-a-token"), (404, {"error": gone}))
        self.table.items[(f"FIELD#{token}", "FIELD")]["expires"] = 1
        self.assertEqual(self.field("field_update", token, status="on_site"), (404, {"error": gone}))

    def test_in_out_and_done(self):
        op, token = self.link()
        status, crew = self.field("field_update", token, person={"id": "W01", "state": "in"})
        self.assertEqual((status, crew["status"]), (200, "on_site"))  # first person In means the team is on site
        self.assertEqual(self.field("field_update", token, status="done"), (400, {"error": "Mark everyone Out first."}))
        self.field("field_update", token, person={"id": "W01", "state": "out"})
        status, crew = self.field("field_update", token, status="done")
        self.assertEqual((status, crew["status"]), (200, "done"))
        board = self.call(self.ALICE, "mission_board", id=op)[1]["crews"][0]
        self.assertEqual((board["status"], set(board["people"]["W01"])), ("done", {"in", "out"}))

    def test_only_own_team_members_and_known_statuses(self):
        _, token = self.link()
        self.assertEqual(self.field("field_update", token, person={"id": "W02", "state": "in"})[0], 400)  # Grace is in Crew 2
        self.assertEqual(self.field("field_update", token, person={"id": "W01", "state": "maybe"})[0], 400)
        self.assertEqual(self.field("field_update", token, status="safe")[0], 400)
        self.assertEqual(self.field("field_update", token)[0], 400)

    def test_deleted_operation_kills_the_link(self):
        op, token = self.link()
        self.call(self.ALICE, "delete", kind="op", id=op)
        self.assertEqual(self.field("field_get", token)[0], 404)



class HazardCheckTest(MissionCase):
    """AI hazard check (task 3): Bedrock judges, code keeps the floor, the report is never lost. Bedrock faked."""
    SOP = {"title": "Club SOP", "sections": [{"id": "3.1", "title": "Electricity", "text": "Never touch a wet switchboard. Call a licensed electrician."}]}

    def setUp(self):
        super().setUp()
        self.make_org(self.ALICE, "NGO A")
        _, (_, out) = self.start(data={**self.OP, "sop": self.SOP})
        self.token = out["links"]["Crew 1|B1"]
        self.sent = []

    def report(self, note, answer=None, error=None, **body):
        def fake(system, content, name, schema, max_tokens):
            self.sent.append((system, content, max_tokens))
            if error:
                raise error
            return answer
        with mock.patch("v2.bedrock_form", fake):
            out = app.handler({"resource": "/invoke", "body": json.dumps({"task": "field_hazard", "token": self.token, "note": note, **body})}, None)
        data = json.loads(out["body"])
        return out["statusCode"], data.get("data") or data

    AI = {"severity": "caution", "category": "electrical", "action": "Keep away from the switchboard.", "call": "Licensed electrician",
          "sop_section": "3.1", "sop_quote": "Never touch a wet switchboard."}

    def test_code_forces_stop_work_for_electrics(self):
        status, out = self.report("Water dripping into the kitchen switchboard", self.AI)
        self.assertEqual((status, out["check"]["severity"], out["check"]["floor"]), (200, "stop_work", "electrical"))
        self.assertEqual(out["check"]["sop_section"], "3.1")  # the quote is in the SOP, so it is kept
        self.assertEqual(self.sent[0][2], 400)  # C2: answer length capped
        self.assertIn("Never touch a wet switchboard", json.dumps(self.sent[0][1]))  # the SOP went with the report

    def test_made_up_sop_quote_is_dropped(self):
        _, out = self.report("Mould on the bedroom wall", {**self.AI, "category": "biological", "sop_quote": "Mould is harmless."})
        self.assertEqual((out["check"]["severity"], out["check"]["sop_section"], out["check"]["sop_quote"]), ("caution", "", ""))

    def test_no_gas_smell_is_not_a_gas_hazard(self):
        _, out = self.report("Muddy floor, no gas smell", {**self.AI, "category": "other"})
        self.assertEqual(out["check"]["severity"], "caution")

    def test_ai_failure_still_saves_a_stop_work_report(self):
        status, out = self.report("Something odd in the store room", error=RuntimeError("timeout"))
        self.assertEqual((status, out["check"]["severity"], out["check"]["by_ai"]), (200, "stop_work", False))
        self.assertEqual(out["warning"], "The AI is busy. The hazard is saved and the coordinator is warned.")
        self.assertEqual(len(out["hazards"]), 1)

    def test_phone_numbers_are_masked_before_the_ai_and_in_storage(self):
        _, out = self.report("Resident Kak Ton 012-3456789 says the wall cracked", self.AI)
        self.assertNotIn("3456789", json.dumps(self.sent[0][1]))
        self.assertNotIn("3456789", json.dumps(out))
        self.assertEqual(out["check"]["severity"], "stop_work")  # "cracked" is structural

    def test_empty_long_and_expired_are_refused_without_ai(self):
        self.assertEqual(self.report("  ")[0], 400)
        self.assertEqual(self.report("x" * 501)[0], 400)
        self.table.items[(f"FIELD#{self.token}", "FIELD")]["expires"] = 1
        self.assertEqual(self.report("wet switchboard")[0], 404)
        self.assertEqual(self.sent, [])

    def test_board_sees_the_hazard(self):
        self.report("Water dripping into the kitchen switchboard", self.AI)
        op = next(k[1].split("#")[1] for k in self.table.items if k[1].startswith("LIVE#"))
        crew = self.call(self.ALICE, "mission_board", id=op)[1]["crews"][0]
        self.assertEqual(crew["hazards"][0]["severity"], "stop_work")


if __name__ == "__main__":
    unittest.main()
