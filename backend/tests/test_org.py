"""Organisation accounts (M4) with an in-memory table and S3. Focus: one organisation can never reach another's data."""
import decimal
import json
import os
import sys
import unittest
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

    def generate_presigned_url(self, op, Params, ExpiresIn):
        return f"https://s3.example/{Params['Key']}?{op}"

    def get_paginator(self, name):
        s3 = self
        return mock.Mock(paginate=lambda Bucket, Prefix: [{"Contents": [{"Key": k} for k in s3.objects if k.startswith(Prefix)]}])

    def delete_objects(self, Bucket, Delete):
        for o in Delete["Objects"]:
            self.objects.discard(o["Key"])


def event(sub, email):
    return {"requestContext": {"authorizer": {"claims": {"sub": sub, "email": email}}}}


class OrgTest(unittest.TestCase):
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

    # ---------- M5: volunteer sign-up link ----------
    FORM = {"name": "Aisyah", "age": 25, "skills": ["first aider", "cleaning"], "certificate": "first aid valid until 2027",
            "transport": "car", "seats": 3, "available": "Sun 8am-12pm", "area": "Kg Contoh Baru", "phone": "+60 12-345 6789", "consent": True}

    def public(self, task, **body):
        status, payload = org.public({"task": task, **body})
        return status, json.loads(app.reply(status, payload)["body"]).get("data", payload)

    def test_signup_link_flow(self):
        self.make_org(self.ALICE, "NGO A")
        _, saved = self.call(self.ALICE, "save", kind="roster", name="Kampung", data={"text": "id,name,age\nW01,Syafiq,27\nW07,Kavitha,29"})
        token = self.call(self.ALICE, "signup_link", mode="new")[1]["token"]
        self.assertEqual(self.public("signup_info", token=token)[1]["org"], "NGO A")
        self.assertEqual(self.public("signup_submit", token=token, form=self.FORM)[0], 200)
        items = self.call(self.ALICE, "pending")[1]["items"]
        self.assertEqual((len(items), items[0]["phone"]), (1, "+60 12-345 6789"))
        self.assertEqual(self.call(self.BOB, "pending")[0], 403)  # Bob has no organisation
        status, out = self.call(self.ALICE, "pending_decide", id=items[0]["id"], decision="approve", roster_id=saved["id"])
        self.assertEqual((status, out["volunteer_id"]), (200, "W08"))
        text = self.call(self.ALICE, "get", kind="roster", id=saved["id"])[1]["data"]["text"]
        self.assertIn('W08,Aisyah,25,"first aider, cleaning",first aid valid until 2027,own car,3,Sun 8am-12pm,Kg Contoh Baru', text)
        self.assertNotIn("345", text)  # the phone number never goes into the roster the AI reads
        self.assertEqual(self.call(self.ALICE, "pending")[1]["items"], [])
        self.assertIn("approved sign-up", [e["action"] for e in self.call(self.ALICE, "audit")[1]["entries"]])

    def test_new_link_replaces_old_and_off_disables(self):
        self.make_org(self.ALICE, "NGO A")
        old = self.call(self.ALICE, "signup_link", mode="new")[1]["token"]
        new = self.call(self.ALICE, "signup_link", mode="new")[1]["token"]
        self.assertEqual(self.public("signup_info", token=old)[0], 400)
        self.assertEqual(self.public("signup_info", token=new)[0], 200)
        self.call(self.ALICE, "signup_link", mode="off")
        self.assertEqual(self.public("signup_submit", token=new, form=self.FORM)[0], 400)
        self.assertEqual(self.public("signup_info", token="../../x")[0], 400)

    def test_signup_form_validation_and_honeypot(self):
        self.make_org(self.ALICE, "NGO A")
        token = self.call(self.ALICE, "signup_link", mode="new")[1]["token"]
        for bad in [{"consent": False}, {"age": "25"}, {"age": 9}, {"skills": ["hacker"]}, {"transport": "jet"}, {"phone": "call me"}, {"name": ""}]:
            with self.subTest(bad=bad):
                self.assertEqual(self.public("signup_submit", token=token, form={**self.FORM, **bad})[0], 400)
        self.assertEqual(self.public("signup_submit", token=token, form={**self.FORM, "website": "spam.example"})[0], 200)
        self.assertEqual(self.call(self.ALICE, "pending")[1]["items"], [])  # the bot's entry was dropped

    def test_reject_and_delete_org_removes_link(self):
        o1 = self.make_org(self.ALICE, "NGO A")
        token = self.call(self.ALICE, "signup_link", mode="new")[1]["token"]
        self.public("signup_submit", token=token, form=self.FORM)
        pid = self.call(self.ALICE, "pending")[1]["items"][0]["id"]
        self.assertEqual(self.call(self.ALICE, "pending_decide", id=pid, decision="reject")[0], 200)
        self.assertEqual(self.call(self.ALICE, "pending_decide", id=pid, decision="approve", roster_id="a" * 32)[0], 400)
        self.call(self.ALICE, "delete_org", confirm="DELETE")
        self.assertEqual(self.public("signup_info", token=token)[0], 400)
        self.assertFalse([k for k in self.table.items if k[0] == f"SIGNUP#{token}"])

    def test_add_to_roster_numbers_and_quotes(self):
        text, new_id = org.add_to_roster("", ["Ali", "30", "cleaning, cooking", "-", "none", "0", "Sun", ""])
        self.assertEqual(new_id, "W01")
        self.assertTrue(text.startswith("id,name,age,role_or_skills"))
        self.assertEqual(org.add_to_roster(text, ["Bo", "31", "-", "-", "none", "0", "Sun", ""])[1], "W02")

    def test_bad_input(self):
        self.make_org(self.ALICE, "NGO A")
        for action, body in [("list", {"kind": "secrets"}), ("get", {"kind": "op", "id": "../x"}), ("save", {"kind": "op", "name": "x", "data": "str"}),
                             ("save", {"kind": "op", "name": "x", "data": {"blob": "x" * 400_000}}), ("invite", {"email": "not-an-email"}), ("nope", {})]:
            with self.subTest(action=action):
                self.assertEqual(self.call(self.ALICE, action, **body)[0], 400)


if __name__ == "__main__":
    unittest.main()
