"""M6: SOP citations are kept only when the quote is really in the SOP."""
import json
import os
import sys
import unittest
from unittest import mock

os.environ.update(MODEL_ID="test-model", ALLOWED_ORIGIN="https://example.cloudfront.net", AWS_DEFAULT_REGION="ap-southeast-5")
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "lambda"))
import app  # noqa: E402
import sop  # noqa: E402
import v2  # noqa: E402

SOP = {"title": "Sample SOP", "sections": [
    {"id": "3.1", "title": "Electrical", "text": "Do not switch on the main switch or touch the switchboard. Hand off to a licensed electrician."},
    {"id": "4.2", "title": "Structural", "text": "If you see cracks in walls, nobody enters until the authorities have checked the house."}]}


class Verify(unittest.TestCase):
    def test_keeps_real_quotes_and_drops_made_up_ones(self):
        hz = [{"sop_section": "§3.1", "sop_quote": "Do not switch on the main  switch"},  # spacing differs: still found
              {"sop_section": "3.1", "sop_quote": "nobody enters until the authorities have checked"},  # wrong section: fixed
              {"sop_section": "9.9", "sop_quote": "volunteers may repair wiring if careful"},  # not in the SOP: dropped
              {"sop_section": "3.1", "sop_quote": "switch"}]  # too short to prove anything: dropped
        sop.verify(hz, SOP)
        self.assertEqual([h["sop_section"] for h in hz], ["3.1", "4.2", "", ""])
        self.assertEqual(hz[2]["sop_quote"], "")

    def test_no_sop_means_no_citations(self):
        hz = [{"sop_section": "3.1", "sop_quote": "Do not switch on the main switch"}]
        self.assertEqual(sop.verify(hz, None)[0]["sop_section"], "")

    def test_read_validates(self):
        self.assertIsNone(sop.read({}))
        for bad in [{"sections": []}, {"sections": [{"id": "1"}]}, {"sections": [{"id": "1", "title": "", "text": "x" * 100_001}]}, "text"]:
            with self.subTest(bad=str(bad)[:40]), self.assertRaises(app.BadRequest):
                sop.read({"sop": bad})


class Requests(unittest.TestCase):
    def test_assess_sends_the_sop_before_a_cache_point_and_verifies(self):
        form = {"house_id": "x", "tasks": [], "tools": [], "hazards": [
            {"category": "electrical", "sop_section": "3.1", "sop_quote": "Hand off to a licensed electrician"},
            {"category": "gas", "sop_section": "5.1", "sop_quote": "call Bomba for gas cylinders"}]}
        with mock.patch.object(v2, "bedrock_form", return_value=form) as bf:
            out = v2.assess_house({"house_id": "B1", "notes": "B1 ; wet sockets", "rules": "R1", "images": [{"name": "a", "data": "/9j/wAARCAABAAEDAREAAhEBAxEB/9k="}], "sop": SOP}, "English")
        content = bf.call_args.args[1]
        self.assertIn("Section 3.1 Electrical", content[0]["text"])
        self.assertEqual(content[1], {"cachePoint": {"type": "default"}})
        self.assertEqual([h["sop_section"] for h in out["hazards"]], ["3.1", ""])

    def test_chat_puts_the_sop_in_the_cached_part_of_the_system_prompt(self):
        req = app.build_request({"task": "chat", "messages": [{"role": "user", "content": "Can Ali fix the socket?"}], "sop": SOP,
                                 "crew_plan": "{}", "job_cards": "[]", "safety": "", "roster": "id", "rules": "r"})
        self.assertIn("Section 4.2 Structural", req["system"][0]["text"])
        self.assertEqual(req["system"][1], {"cachePoint": {"type": "default"}})
        self.assertIn("Crew plan", req["system"][2]["text"])
        no_sop = app.build_request({"task": "chat", "messages": [{"role": "user", "content": "hi"}], "crew_plan": "{}",
                                    "job_cards": "[]", "safety": "", "roster": "id", "rules": "r"})
        self.assertEqual(len(no_sop["system"]), 1)

    def test_sop_job_reads_then_deletes_the_upload(self):
        s3 = mock.MagicMock()
        s3.get_object.return_value = {"Body": mock.MagicMock(read=lambda: b"%PDF")}
        out = {"title": "SOP", "sections": [{"id": "1", "title": "PPE", "text": "Wear boots."}, {"id": "", "title": "", "text": ""}]}
        with mock.patch.object(v2, "_s3", s3), mock.patch.object(v2, "PHOTOS", "bucket"), mock.patch.object(v2, "bedrock_form", return_value=out), \
             mock.patch.object(v2, "_stage") as stage:
            v2.worker({"job_id": "a" * 32, "kind": "sop", "format": "pdf"})
        s3.delete_object.assert_called_once_with(Bucket="bucket", Key="sop-tmp/" + "a" * 32)
        result = json.loads(stage.call_args.kwargs["result"])
        self.assertEqual(result["sections"], [{"id": "1", "title": "PPE", "text": "Wear boots."}])

    def test_sop_job_failure_is_reported_and_upload_still_deleted(self):
        s3 = mock.MagicMock()
        s3.get_object.return_value = {"Body": mock.MagicMock(read=lambda: b"%PDF")}
        with mock.patch.object(v2, "_s3", s3), mock.patch.object(v2, "PHOTOS", "bucket"), \
             mock.patch.object(v2, "bedrock_form", side_effect=RuntimeError("answer cut off")), mock.patch.object(v2, "_stage") as stage:
            v2.worker({"job_id": "b" * 32, "kind": "sop", "format": "pdf"})
        s3.delete_object.assert_called_once()
        self.assertIn("too long", stage.call_args.kwargs["error"])


if __name__ == "__main__":
    unittest.main()
