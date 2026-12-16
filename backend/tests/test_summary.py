"""Crew summary for the chat (backend/lambda/summary.py): counts and lists made by code. No AWS calls."""
import json
import os
import sys
import unittest

os.environ.update(MODEL_ID="test-model", ALLOWED_ORIGIN="https://example.cloudfront.net", AWS_DEFAULT_REGION="ap-southeast-5")
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "lambda"))
import app  # noqa: E402
from summary import chat_plan, crew_summary  # noqa: E402

# The plan from the Lab 1 run (docs/prompt-tests.md), cut down: the chat said "B1 is full (4 of 4)", "no transport space"
# (the planning AI's note says "4 seats, all used") and left B4 out of the Not ready houses.
CHECKS = [
    {"id": "W01", "name": "Syafiq", "can_be_assigned": True, "counts_as": ["team leader"], "vehicle": "car", "free_seats": 4},
    {"id": "W02", "name": "Grace", "can_be_assigned": True, "counts_as": ["first aider"], "vehicle": "none", "free_seats": 0},
    {"id": "W03", "name": "Azman", "can_be_assigned": True, "counts_as": ["electrician"], "vehicle": "van", "free_seats": 2},
    {"id": "W04", "name": "Nadia", "can_be_assigned": True, "counts_as": [], "vehicle": "none", "free_seats": 0},
    {"id": "W06", "name": "Ahmad", "can_be_assigned": False, "counts_as": [], "vehicle": "none", "free_seats": 0},
    {"id": "W11", "name": "Hakim", "can_be_assigned": True, "counts_as": [], "vehicle": "motorbike", "free_seats": 0},
    {"id": "W14", "name": "Siti Aminah", "can_be_assigned": True, "counts_as": ["first aider"], "vehicle": "none", "free_seats": 0},
    {"id": "W17", "name": "Priyanka", "can_be_assigned": True, "counts_as": ["team leader"], "vehicle": "car", "free_seats": 4},
]
PLAN = {"volunteer_checks": CHECKS, "crews": [
    {"crew": "Crew B1", "house_id": "B1", "status": "ready", "transport": "W01 car (4 seats, all used)", "members": [
        {"id": "W01", "name": "Syafiq", "role": "team leader"}, {"id": "W02", "name": "Grace", "role": "first aider"},
        {"id": "W03", "name": "Azman", "role": "electrician"}, {"id": "W04", "name": "Nadia", "role": "general"}]},
    {"crew": "Crew B2", "house_id": "B2", "status": "not_ready", "missing": "Structural check required", "members": [
        {"id": "W17", "name": "Priyanka", "role": "team leader"}, {"id": "W14", "name": "Siti Aminah", "role": "first aider"}]},
    {"crew": "Crew B4", "house_id": "B4", "status": "not_ready", "missing": "W17, W14 already in another crew", "members": []},
]}


class CrewSummary(unittest.TestCase):
    def setUp(self):
        self.text = crew_summary(json.dumps(PLAN), 5)

    def line(self, house):
        return next(x for x in self.text.splitlines() if f"house {house}:" in x)

    def test_lists_every_house_by_status(self):
        self.assertIn("Ready houses: B1. Not ready houses: B2, B4.", self.text)

    def test_counts_places_against_the_maximum(self):
        self.assertIn("4 of max 5 members (1 place(s) free)", self.line("B1"))
        self.assertIn("0 of max 5 members (5 place(s) free)", self.line("B4"))

    def test_counts_seats_from_the_volunteer_checks_not_the_ai_note(self):
        # Syafiq 4 + Azman 2 seats; Grace and Nadia have no transport. The AI's "all used" note is ignored.
        self.assertIn("Seats: 6 free in members' vehicles, 2 member(s) need a seat, 4 seat(s) left.", self.line("B1"))

    def test_motorbike_is_own_transport_but_carries_nobody(self):
        plan = {**PLAN, "crews": [{"crew": "X", "house_id": "H1", "status": "ready", "members": [{"id": "W11"}, {"id": "W04"}]}]}
        self.assertIn("Seats: 0 free in members' vehicles, 1 member(s) need a seat, 0 seat(s) left.", crew_summary(json.dumps(plan), 5))

    def test_not_ready_crews_are_proposals_and_their_people_are_free(self):
        self.assertIn("Proposed members (not sent): Priyanka (W17, team leader)", self.line("B2"))
        self.assertIn("Missing: Structural check required", self.line("B2"))
        free = next(x for x in self.text.splitlines() if x.startswith("Volunteers who can be assigned"))
        self.assertIn("Siti Aminah (W14, first aider)", free)
        self.assertIn("Hakim (W11)", free)
        self.assertNotIn("Ahmad", free)  # cannot be assigned
        self.assertNotIn("Syafiq", free)  # already in a ready crew

    def test_without_a_maximum_only_the_count(self):
        self.assertIn("4 members.", crew_summary(json.dumps(PLAN)).splitlines()[2])

    def test_unreadable_plan_gives_no_summary(self):
        for bad in [None, "", "(empty)", "not json", "[]", json.dumps({"crews": "x"})]:
            self.assertEqual(crew_summary(bad, 5), "", bad)


class ChatPlan(unittest.TestCase):
    def test_run_details_are_dropped_and_the_plan_kept(self):
        plan = {**PLAN, "gaps": [{"house_id": "B2", "what_is_needed": "van"}], "possible_duplicates": [["W04", "W10"]],
                "replan": {"instruction": "W02 cannot come", "summary": "Moved W14"},
                "model": "Claude Haiku 4.5", "fallback_reason": "gateway daily limit reached", "seconds": 21, "future_field": "x"}
        out = json.loads(chat_plan(json.dumps(plan)))
        self.assertEqual(sorted(out), ["crews", "gaps", "possible_duplicates", "replan", "volunteer_checks"])
        self.assertEqual(out["crews"], PLAN["crews"])

    def test_text_that_is_not_a_plan_is_left_alone(self):
        for text in ["Crew A", "", "[1, 2]", "(empty)"]:
            self.assertEqual(chat_plan(text), text)


class ChatRequest(unittest.TestCase):
    def body(self, **extra):
        return {"task": "chat", "messages": [{"role": "user", "content": "Which houses are not ready?"}],
                "crew_plan": json.dumps(PLAN), "roster": "r", "rules": "6. Maximum 5 volunteers per crew", **extra}

    def system_text(self, body):
        return "\n".join(b.get("text", "") for b in app.build_request(body)["system"])

    def test_chat_data_starts_with_the_code_summary(self):
        text = self.system_text(self.body(settings={"max_crew_size": 5}))
        self.assertIn("## Crew summary\nCounted by code", text)
        self.assertLess(text.index("## Crew summary"), text.index("## Crew plan"))
        self.assertIn("4 of max 5 members", text)

    def test_old_pages_without_settings_still_work(self):
        text = self.system_text(self.body())
        self.assertIn("## Crew summary", text)
        self.assertIn("4 members.", text)

    def test_the_model_name_never_reaches_the_chat(self):
        plan = json.dumps({**PLAN, "model": "Claude Haiku 4.5", "fallback_reason": "gateway error 500", "seconds": 21})
        text = self.system_text(self.body(crew_plan=plan))
        for leak in ("Claude Haiku", "fallback_reason", "gateway error", '"seconds"'):
            self.assertNotIn(leak, text)
        self.assertIn('"crews"', text)

    def test_no_plan_no_summary(self):
        self.assertNotIn("## Crew summary", self.system_text(self.body(crew_plan="not a plan")))

    def test_bad_settings_are_ignored(self):
        for settings in ["5", {"max_crew_size": "5"}, {"max_crew_size": -1}]:
            self.assertIn("4 members.", self.system_text(self.body(settings=settings)))

    def test_summary_survives_the_sop_cache_layout(self):
        sop = {"title": "SOP", "sections": [{"id": "1", "title": "Power", "text": "Never switch power on."}]}
        req = app.build_request(self.body(settings={"max_crew_size": 5}, sop=sop))
        self.assertIn("## Crew summary", req["system"][2]["text"])  # after the cache point, with the other changing data


if __name__ == "__main__":
    unittest.main()
