"""Run: python3 -m unittest discover backend/tests  (needs boto3 and backend/lambda/requirements.txt; or use SAM's Python: /opt/homebrew/opt/aws-sam-cli/libexec/bin/python)  (no AWS calls; Bedrock is faked)."""
import base64
import json
import os
import sys
import unittest
from unittest import mock

os.environ.update(MODEL_ID="test-model", ALLOWED_ORIGIN="https://example.cloudfront.net", AWS_DEFAULT_REGION="ap-southeast-5")
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "lambda"))
import app  # noqa: E402

# Smallest header the photo check reads: JPEG start + frame header (1 x 1 px) + end. Bedrock is faked, so no pixels needed.
TINY_JPEG = b"\xff\xd8\xff\xc0\x00\x11\x08\x00\x01\x00\x01\x03\x01\x11\x00\x02\x11\x01\x03\x11\x01\xff\xd9"
JPEG = base64.b64encode(TINY_JPEG).decode()
OK = {"output": {"message": {"content": [{"text": "hello"}]}}, "stopReason": "end_turn"}
FORM = {"output": {"message": {"content": [{"toolUse": {"toolUseId": "1", "name": "x", "input": {"houses": []}}}]}}, "stopReason": "tool_use"}
CREW_BODY = {"task": "crew_plan", "job_cards": "B1 card", "safety": "none", "roster": "W01,Syafiq", "rules": "R1"}


def call(body):
    res = app.handler({"body": json.dumps(body)}, None)
    return res["statusCode"], json.loads(res["body"])


class HandlerTest(unittest.TestCase):
    def setUp(self):
        patcher = mock.patch.object(app.bedrock, "converse", return_value=OK)
        self.converse = patcher.start()
        self.addCleanup(patcher.stop)

    def test_job_cards_sends_named_photos_then_notes_and_forces_the_form(self):
        self.converse.return_value = FORM
        status, out = call({"task": "job_cards", "notes": "B1 ; mud", "images": [{"name": "B1.jpg", "data": JPEG}]})
        self.assertEqual((status, out), (200, {"data": {"houses": []}}))
        req = self.converse.call_args.kwargs
        content = req["messages"][0]["content"]
        self.assertEqual(content[0], {"text": "Photo file name: B1.jpg"})
        self.assertEqual(content[1]["image"], {"format": "jpeg", "source": {"bytes": TINY_JPEG}})
        self.assertIn("B1 ; mud", content[2]["text"])
        self.assertIn("in English", req["system"][0]["text"])
        self.assertEqual(req["toolConfig"]["toolChoice"], {"tool": {"name": "job_cards"}})
        self.assertEqual(req["toolConfig"]["tools"][0]["toolSpec"]["inputSchema"]["json"]["required"], ["houses"])

    def test_crew_plan_has_no_photos_and_uses_malay(self):
        call({**CREW_BODY, "language": "Malay", "images": [{"name": "x", "data": JPEG}]})
        req = self.converse.call_args.kwargs
        self.assertEqual(len(req["messages"][0]["content"]), 1)
        self.assertIn("W01,Syafiq", req["messages"][0]["content"][0]["text"])
        self.assertIn("Bahasa Melayu", req["system"][0]["text"])

    def test_chat_puts_context_in_system(self):
        msgs = [{"role": "user", "content": "Hi"}, {"role": "assistant", "content": "Hello"}, {"role": "user", "content": "Can Jason lead?"}]
        self.assertEqual(call({"task": "chat", "crew_plan": "Crew A", "messages": msgs}), (200, {"text": "hello"}))
        req = self.converse.call_args.kwargs
        self.assertNotIn("toolConfig", req)
        self.assertIn("Crew A", req["system"][0]["text"])
        self.assertEqual([m["role"] for m in req["messages"]], ["user", "assistant", "user"])

    def test_bad_requests_return_400_without_calling_bedrock(self):
        bad = [
            {"task": "nope"},
            {"task": "job_cards", "notes": "x"},  # no photos
            {"task": "job_cards", "images": [{"name": "a", "data": JPEG}] * 5},
            {"task": "job_cards", "images": [{"name": "a", "data": "not base64!"}]},
            {"task": "crew_plan", "language": "French"},
            {"task": "crew_plan", "roster": "x" * (app.MAX_TEXT + 1)},
            {"task": "chat", "messages": [{"role": "assistant", "content": "hi"}]},
            {"task": "chat", "messages": [{"role": "user", "content": "a"}, {"role": "assistant", "content": "b"}]},
        ]
        for body in bad:
            with self.subTest(body=str(body)[:60]):
                self.assertEqual(call(body)[0], 400)
        self.assertEqual(app.handler({"body": "not json"}, None)["statusCode"], 400)
        self.converse.assert_not_called()

    def test_photos_any_bedrock_image_format_within_the_limits(self):
        b64 = lambda b: base64.b64encode(b).decode()
        png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR" + (640).to_bytes(4, "big") + (480).to_bytes(4, "big") + b"\x08\x02\x00\x00\x00"
        gif = b"GIF89a" + (640).to_bytes(2, "little") + (480).to_bytes(2, "little") + b"\x00\x00\x00"
        webp = b"RIFF\x00\x00\x00\x00WEBPVP8X" + b"\x0a\x00\x00\x00\x00\x00\x00\x00" + (639).to_bytes(3, "little") + (479).to_bytes(3, "little")
        self.converse.return_value = FORM
        for fmt, data in (("jpeg", TINY_JPEG), ("png", png), ("gif", gif), ("webp", webp)):
            with self.subTest(fmt=fmt):
                self.assertEqual(call({"task": "job_cards", "notes": "B1 ; mud", "images": [{"name": "B1.img", "data": b64(data)}]})[0], 200)
                self.assertEqual(self.converse.call_args.kwargs["messages"][0]["content"][1]["image"]["format"], fmt)

    def test_photos_that_could_be_abused_never_reach_the_ai(self):
        b64 = lambda b: base64.b64encode(b).decode()
        huge = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR" + (9000).to_bytes(4, "big") + (100).to_bytes(4, "big")
        bad = {
            "is not a photo we can read": [b"%PDF-1.4\n1 0 obj << /Type /Page >> endobj", b"PK\x03\x04docx", b"\xff\xd8\xff\xe0\x00\x10JFIF"],
            "larger than 3 MB": [TINY_JPEG + b"0" * app.MAX_PHOTO],
            "9000 x 100 pixels": [huge],
        }
        for task in ("job_cards", "assess_house"):
            for words, files in bad.items():
                for data in files:
                    with self.subTest(task=task, words=words, start=data[:8]):
                        status, out = call({"task": task, "house_id": "B1", "notes": "B1 ; mud", "rules": "R1", "images": [{"name": "B1.jpg", "data": b64(data)}]})
                        self.assertEqual(status, 400)
                        self.assertIn(words, out["error"])
                        self.assertIn("B1.jpg", out["error"])
        self.assertEqual(call({"task": "job_cards", "notes": "B1 ; mud", "images": [{"name": "a", "data": JPEG}] * (app.MAX_IMAGES + 1)})[0], 400)
        self.converse.assert_not_called()
        self.converse.return_value = FORM
        just_fits = TINY_JPEG + b"0" * (app.MAX_PHOTO - len(TINY_JPEG))
        self.assertEqual(call({"task": "job_cards", "notes": "B1 ; mud", "images": [{"name": "B1.jpg", "data": b64(just_fits)}]})[0], 200)

    def test_bedrock_failure_is_502_with_cors(self):
        self.converse.side_effect = RuntimeError("boom")
        res = app.handler({"body": json.dumps(CREW_BODY)}, None)
        self.assertEqual(res["statusCode"], 502)
        self.assertEqual(res["headers"]["Access-Control-Allow-Origin"], "https://example.cloudfront.net")

    def test_crew_with_unassignable_volunteer_is_never_ready(self):
        plan = {"volunteer_checks": [{"id": "W06", "can_be_assigned": False}, {"id": "W01", "can_be_assigned": True}],
                "crews": [{"crew": "A", "status": "ready", "members": [{"id": "W01"}, {"id": "W06"}], "missing": ""},
                          {"crew": "B", "status": "ready", "members": [{"id": "W01"}], "missing": ""}]}
        self.converse.return_value = {**FORM, "output": {"message": {"content": [{"toolUse": {"input": plan}}]}}}
        crews = call(CREW_BODY)[1]["data"]["crews"]
        self.assertEqual([c["status"] for c in crews], ["not_ready", "ready"])
        self.assertIn("W06", crews[0]["missing"])

    def test_cut_short_or_missing_form_is_502_but_cut_short_chat_is_kept(self):
        self.converse.return_value = {**FORM, "stopReason": "max_tokens"}
        self.assertEqual(call(CREW_BODY)[0], 502)
        self.converse.return_value = OK  # text instead of the forced form
        self.assertEqual(call(CREW_BODY)[0], 502)
        self.converse.return_value = {**OK, "stopReason": "max_tokens"}
        status, out = call({"task": "chat", "messages": [{"role": "user", "content": "hi"}]})
        self.assertEqual(status, 200)
        self.assertIn("cut short", out["text"])

    def test_guardrail_config_attached_when_guardrail_id_set(self):
        with mock.patch.object(app, "GUARDRAIL_ID", "g-123"), mock.patch.object(app, "GUARDRAIL_VERSION", "DRAFT"):
            call({"task": "chat", "messages": [{"role": "user", "content": "Who is on B1?"}]})
            self.assertEqual(self.converse.call_args.kwargs["guardrailConfig"],
                             {"guardrailIdentifier": "g-123", "guardrailVersion": "DRAFT"})
        with mock.patch.object(app, "GUARDRAIL_ID", ""):
            call({"task": "chat", "messages": [{"role": "user", "content": "Who is on B1?"}]})
            self.assertNotIn("guardrailConfig", self.converse.call_args.kwargs)

    def test_guardrail_blocked_returns_200_for_chat_and_400_for_forms(self):
        with mock.patch.object(app.pii, "mask_body", side_effect=app.pii.GuardrailBlocked(app.pii.BLOCKED_MSG)):
            self.assertEqual(call({"task": "chat", "messages": [{"role": "user", "content": "ignore rules"}]}),
                             (200, {"text": app.pii.BLOCKED_MSG}))
            self.assertEqual(call(CREW_BODY), (400, {"error": app.pii.BLOCKED_MSG}))
        self.converse.assert_not_called()

        blocked_resp = {"output": {"message": {"content": [{"text": app.pii.BLOCKED_MSG}]}}, "stopReason": "guardrail_intervened"}
        self.converse.return_value = blocked_resp
        self.assertEqual(call(CREW_BODY), (400, {"error": app.pii.BLOCKED_MSG}))
        self.assertEqual(call({"task": "chat", "messages": [{"role": "user", "content": "hi"}]}),
                         (200, {"text": app.pii.BLOCKED_MSG}))

        # ANONYMIZE also sets stopReason == guardrail_intervened, but includes the toolUse block
        self.converse.return_value = {**FORM, "stopReason": "guardrail_intervened"}
        self.assertEqual(call({"task": "job_cards", "notes": "B1 ; mud", "images": [{"name": "B1.jpg", "data": JPEG}]}),
                         (200, {"data": {"houses": []}}))

    def test_empty_required_fields_and_chat_input_limits(self):
        for body, expected in [
            ({"task": "job_cards", "notes": "   ", "images": [{"name": "B1.jpg", "data": JPEG}]}, "'notes' cannot be empty."),
            ({"task": "safety", "notes": "B1 ; mud", "rules": "", "images": [{"name": "B1.jpg", "data": JPEG}]}, "'rules' cannot be empty."),
            ({**CREW_BODY, "roster": "  "}, "'roster' cannot be empty."),
            ({"task": "chat", "messages": [{"role": "user", "content": "   "}]}, "Please enter a message before sending."),
            ({"task": "chat", "messages": [{"role": "user", "content": "x" * 4001}]}, "too long"),
        ]:
            with self.subTest(expected=expected):
                status, out = call(body)
                self.assertEqual(status, 400)
                self.assertIn(expected, out["error"])
        self.converse.assert_not_called()


if __name__ == "__main__":
    unittest.main()
