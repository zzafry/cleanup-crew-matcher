"""Hard-rule engine tests, built from the Stage 1 traps (test case T1, roster B, Sunday). No AWS calls."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "lambda"))
import engine  # noqa: E402

S = {"date": "2026-11-15", "min_age": 18, "exact_age_required": True, "max_crew_size": 5,
     "required_roles": ["team leader", "first aider"], "structural_not_ready": True,
     "electrical_needs_electrician": True, "bulky_needs_vehicle": True}


def vol(id, age=30, exact=True, roles=(), certs=(), avail="yes", vehicle="none", name=None, lives_in="Kg A"):
    return {"id": id, "name": name or id, "age": age, "age_text": str(age), "age_exact": exact, "roles": list(roles),
            "certificates": list(certs), "available_for_session": avail, "availability_text": "", "vehicle": vehicle, "lives_in": lives_in}


def fa(expires, precision="day", expired=False):
    return {"role": "first aider", "text": "", "expires_on": expires, "precision": precision, "expired_stated": expired}


def elec(expires, precision="year", expired=False):
    return {"role": "electrician", "text": "", "expires_on": expires, "precision": precision, "expired_stated": expired}


class VolunteerChecks(unittest.TestCase):
    def check(self, v):
        return engine.check_volunteer(v, S)

    def test_t1_traps(self):
        w07 = self.check(vol("W07", roles=["first aider"], certs=[fa("2026-11-10")]))  # trap 1
        self.assertTrue(w07["can_be_assigned"])
        self.assertNotIn("first aider", w07["counts_as"])
        self.assertIn("before the clean-up", " ".join(w07["reasons"]))
        self.assertFalse(self.check(vol("W06", age=17))["can_be_assigned"])  # trap 2
        self.assertFalse(self.check(vol("W08", avail="no"))["can_be_assigned"])  # trap 3
        w09 = self.check(vol("W09", roles=["electrician"], certs=[elec("2025-01-01", expired=True)]))  # trap 4
        self.assertNotIn("electrician", w09["counts_as"])
        w15 = self.check(vol("W15", age=18, exact=False))  # trap 6: "18+"
        self.assertFalse(w15["can_be_assigned"])
        self.assertIn("exact age", w15["needs_question"])
        w16 = self.check(vol("W16", age=None))  # trap 7: blank
        self.assertFalse(w16["can_be_assigned"])
        self.assertTrue(w16["needs_question"])

    def test_valid_roles_count(self):
        w02 = self.check(vol("W02", roles=["first aider"], certs=[fa("2027-01-01", "year")]))
        w03 = self.check(vol("W03", roles=["electrician"], certs=[elec("2028-01-01")]))
        w01 = self.check(vol("W01", roles=["team leader"]))
        self.assertEqual((w02["counts_as"], w03["counts_as"], w01["counts_as"]), (["first aider"], ["electrician"], ["team leader"]))

    def test_year_only_expiry_is_conservative(self):
        # "valid until 2026" counts only up to 1 Jan 2026: not valid on 15 Nov 2026
        self.assertFalse(engine.cert_status(fa("2026-01-01", "year"), engine.date(2026, 11, 15))[0])
        self.assertTrue(engine.cert_status(fa("2026-11-15"), engine.date(2026, 11, 15))[0])  # same day is valid

    def test_unknown_expiry_is_not_counted_and_unclear_availability_is_a_question(self):
        ravi = self.check(vol("V03", roles=["electrician"], certs=[{"role": "electrician", "text": "listed as qualified", "expires_on": "", "precision": "unknown", "expired_stated": False}]))
        self.assertNotIn("electrician", ravi["counts_as"])
        amir = self.check(vol("V14", avail="unclear"))
        self.assertFalse(amir["can_be_assigned"])
        self.assertTrue(amir["needs_question"])

    def test_possible_duplicates(self):  # T1 trap 12: W04 Nadia / W10 Nadia R.
        vols = [vol("W04", 22, name="Nadia", lives_in="Kg Contoh Baru"), vol("W10", 22, name="Nadia R.", lives_in="Kg Contoh Baru"), vol("W11", 20, name="Hakim")]
        self.assertEqual(engine.possible_duplicates(vols), [["W04", "W10"]])


class PlanGuards(unittest.TestCase):
    def setUp(self):
        vols = [vol("W01", roles=["team leader"]), vol("W02", roles=["first aider"], certs=[fa("2027-06-01")]),
                vol("W03", roles=["electrician"], certs=[elec("2028-01-01")], vehicle="van"),
                vol("W07", roles=["first aider"], certs=[fa("2026-11-10")]), vol("W06", age=17), vol("W11"), vol("W12"), vol("W14")]
        self.checks = [engine.check_volunteer(v, S) for v in vols]

    def crew(self, name, house, *members, status="ready"):
        return {"crew": name, "house_id": house, "status": status, "missing": "", "transport": "",
                "members": [{"id": i, "name": i, "role": r} for i, r in members]}

    def guard(self, crews, houses=None):
        houses = houses or {c["house_id"]: {"hazards": set(), "bulky": False} for c in crews}
        return engine.guard_plan({"crews": crews, "gaps": []}, self.checks, houses, S)

    def test_good_crew_stays_ready(self):
        out = self.guard([self.crew("A", "B1", ("W01", "team leader"), ("W02", "first aider"), ("W11", "cleaner"))])
        self.assertEqual(out["crews"][0]["status"], "ready")
        self.assertTrue(all(c["pass"] for c in out["crews"][0]["code_checks"]))

    def test_each_hard_rule_downgrades_a_ready_crew(self):
        cases = {
            "ineligible member": [("W01", "team leader"), ("W02", "first aider"), ("W06", "cleaner")],
            "expired first aider": [("W01", "team leader"), ("W07", "first aider")],
            "no team leader": [("W02", "first aider"), ("W11", "cleaner")],
            "too big": [("W01", "team leader"), ("W02", "first aider"), ("W11", "c"), ("W12", "c"), ("W14", "c"), ("W03", "c")],
        }
        for label, members in cases.items():
            with self.subTest(label):
                self.assertEqual(self.guard([self.crew("A", "B1", *members)])["crews"][0]["status"], "not_ready")

    def test_one_person_in_two_crews(self):
        out = self.guard([self.crew("A", "B1", ("W01", "team leader"), ("W02", "first aider")),
                          self.crew("B", "B2", ("W01", "team leader"), ("W02", "first aider"))])
        self.assertEqual([c["status"] for c in out["crews"]], ["ready", "not_ready"])

    def test_house_hazards(self):
        tl_fa = [("W01", "team leader"), ("W02", "first aider")]
        houses = {"B2": {"hazards": {"structural"}, "bulky": False}, "B3": {"hazards": {"electrical"}, "bulky": False}, "B4": {"hazards": set(), "bulky": True}}
        out = self.guard([self.crew("A", "B2", *tl_fa)], {"B2": houses["B2"]})
        self.assertEqual(out["crews"][0]["status"], "not_ready")  # T1 trap 10
        out = self.guard([self.crew("A", "B3", *tl_fa)], {"B3": houses["B3"]})
        self.assertEqual(out["crews"][0]["status"], "ready")  # T1 trap 9: crew may clean; the electrical job is a hand-off gap
        self.assertIn("electrician", out["gaps"][0]["what_is_needed"])
        out = self.guard([self.crew("A", "B3", *tl_fa, ("W03", "electrician"))], {"B3": houses["B3"]})
        self.assertEqual(out["crews"][0]["status"], "ready")
        plan = {"crews": [self.crew("A", "B4", *tl_fa, ("W03", "driver"))], "gaps": [{"house_id": "B4", "what_is_needed": "Van for bulky waste"}]}
        out = engine.guard_plan(plan, self.checks, {"B4": houses["B4"]}, S)
        self.assertEqual(out["gaps"], [])  # W03's van covers it: the AI's gap is dropped
        out = self.guard([self.crew("A", "B4", *tl_fa)], {"B4": houses["B4"]})
        self.assertEqual(out["crews"][0]["status"], "ready")  # rule 8: bulky waste is a gap, not a block
        self.assertIn("lorry", out["gaps"][0]["what_is_needed"])

    def test_house_without_a_crew_is_added_as_not_ready(self):
        out = self.guard([self.crew("A", "B1", ("W01", "team leader"), ("W02", "first aider"))],
                         {"B1": {"hazards": set(), "bulky": False}, "B4": {"hazards": set(), "bulky": False}})
        self.assertEqual([(c["house_id"], c["status"]) for c in out["crews"]], [("B1", "ready"), ("B4", "not_ready")])


if __name__ == "__main__":
    unittest.main()
