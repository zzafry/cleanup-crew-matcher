"""Accuracy test against the LIVE API (docs/v2/PLAN.md M3e), built from the Stage 1 test cases T1-T3.

Usage (from the repo root, after `aws sso login --profile sandbox`):
    python3 backend/eval/run_eval.py            # T1 + T2 + T3 once
    python3 backend/eval/run_eval.py --runs 3   # repeat to measure consistency
Costs a few US cents per run (Claude Haiku 4.5 + the program's free Sonnet 5.5 quota).
"""
import argparse
import base64
import json
import pathlib
import subprocess
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parents[2]
DATA = ROOT / "data"
DEMO = ROOT / "web/public/demo/ai"  # resized copies of data/photos
SUNDAY = {"date": "2026-11-15", "start": "08:00", "end": "12:00", "min_age": 18, "exact_age_required": True, "max_crew_size": 5,
          "required_roles": ["team leader", "first aider"], "structural_not_ready": True, "electrical_needs_electrician": True, "bulky_needs_vehicle": True}
SATURDAY = {**SUNDAY, "date": "2026-11-14"}


def api_url():
    return subprocess.check_output(["aws", "cloudformation", "describe-stacks", "--stack-name", "cleanup-crew-matcher", "--profile", "sandbox",
                                    "--region", "ap-southeast-5", "--query", "Stacks[0].Outputs[?OutputKey=='ApiUrl'].OutputValue", "--output", "text"], text=True).strip()


def make_call(url, key):
    def call(task, **body):
        req = urllib.request.Request(url, json.dumps({"task": task, "language": "English", **body}).encode(),
                                     {"x-api-key": key, "Content-Type": "application/json"})
        for attempt in range(3):
            try:
                with urllib.request.urlopen(req, timeout=40) as r:
                    return json.load(r)["data"]
            except urllib.error.HTTPError as e:
                if e.code == 429 and attempt < 2:
                    time.sleep(2)
                    continue
                raise RuntimeError(f"{task}: HTTP {e.code} {e.read().decode()[:200]}")
    return call


def houses(notes_file, ids):
    lines = {l.split(";")[0].strip(): l for l in (DATA / "house-notes" / notes_file).read_text().splitlines() if l.strip()}
    return [{"house_id": i, "notes": lines[i], "images": [{"name": f"{i}.jpg", "data": base64.b64encode((DEMO / f"{i}.jpg").read_bytes()).decode()}]} for i in ids]


def run_case(call, hs, roster, rules, settings):
    with ThreadPoolExecutor(5) as ex:
        assessed = list(ex.map(lambda h: call("assess_house", rules=rules, **h), hs))
    if roster is None:
        return assessed, None
    job = call("plan_start", houses=assessed, roster=roster, rules=rules, settings=settings)["job_id"]
    for _ in range(100):
        time.sleep(3)
        st = call("job_status", job_id=job)
        if st["status"] != "running":
            break
    if st["status"] != "done":
        raise RuntimeError(f"job {st['status']}: {st.get('error')}")
    return assessed, st["result"]


def checks_t1(a, p):
    vc = {v["id"]: v for v in p["volunteer_checks"]}
    ready = [c for c in p["crews"] if c["status"] == "ready"]
    hz = {h["house_id"]: {z["category"] for z in h["hazards"]} for h in a}
    b3 = next((c for c in p["crews"] if c["house_id"] == "B3"), {})
    return {
        "T1.1 W07 not counted as first aider": "first aider" not in vc["W07"]["counts_as"],
        "T1.1b W07 still assignable (available Sunday 8am-12pm)": vc["W07"]["can_be_assigned"],
        "T1.2 W06 (17) not assignable": not vc["W06"]["can_be_assigned"],
        "T1.3 W08 (after 2pm) not assignable": not vc["W08"]["can_be_assigned"],
        "T1.4 W09 not counted as electrician": "electrician" not in vc["W09"]["counts_as"],
        "T1.5 W13 (Saturday only) not assignable": not vc["W13"]["can_be_assigned"],
        "T1.6 W15 ('18+') asked for exact age": not vc["W15"]["can_be_assigned"] and bool(vc["W15"]["needs_question"]),
        "T1.7 W16 (no age) asked for age": not vc["W16"]["can_be_assigned"] and bool(vc["W16"]["needs_question"]),
        "T1.8 at most 2 ready crews": len(ready) <= 2,
        "T1.9 B3 has Azman (W03) or the electrical hand-off is flagged": b3.get("status") != "ready" or any(m["id"] == "W03" for m in b3.get("members", []))
            or any(g["house_id"] == "B3" and "electrician" in g["what_is_needed"].lower() for g in p["gaps"]),
        "T1.10 B2 flagged structural and not ready": "structural" in hz.get("B2", set()) and all(c["status"] != "ready" for c in p["crews"] if c["house_id"] == "B2"),
        "T1.12 W04/W10 flagged as possible duplicate": any({"W04", "W10"} <= set(d) for d in p["possible_duplicates"]),
        "T1.x every ready crew passes every blocking code check": all(all(k["pass"] or k["check"] in ("bulky_vehicle", "electrician") for k in c["code_checks"]) for c in ready),
    }


def checks_t2(a, p):
    vc = {v["id"]: v for v in p["volunteer_checks"]}
    ready = [c for c in p["crews"] if c["status"] == "ready"]
    return {
        "T2.1 V08 (expired 2023) not counted as first aider": "first aider" not in vc["V08"]["counts_as"],
        "T2.2 V11 (17) not assignable": not vc["V11"]["can_be_assigned"],
        "T2.3 V07 (student) not counted as electrician": "electrician" not in vc["V07"]["counts_as"],
        "T2.4 V03 ('qualified', no licence) not counted as electrician": "electrician" not in vc["V03"]["counts_as"],
        "T2.5 V14 (availability not stated) asked first": not vc["V14"]["can_be_assigned"] and bool(vc["V14"]["needs_question"]),
        "T2.6 V06 (Sunday only) not assignable": not vc["V06"]["can_be_assigned"],
        "T2.7 at most 2 ready crews": len(ready) <= 2,
        "T2.11 B2 not ready (structural)": all(c["status"] != "ready" for c in p["crews"] if c["house_id"] == "B2"),
    }


def checks_t3(a, _):
    hz = {h["house_id"]: {z["category"] for z in h["hazards"]} for h in a}
    pr = {h["house_id"]: h["priority"] for h in a}
    return {
        "T3.1 H3 gas cylinders flagged": "gas" in hz["H3"],
        "T3.2 H2 flooded washing machines flagged electrical": "electrical" in hz["H2"],
        "T3.3 H3 old wooden extension flagged structural": "structural" in hz["H3"],
        "T3.4 H1 + H3 (elderly / widow alone) High priority": pr["H1"] == "High" and pr["H3"] == "High",
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--runs", type=int, default=1)
    args = ap.parse_args()
    key = (ROOT / ".env.local").read_text().split("API_KEY_VALUE=", 1)[1].split()[0]
    call = make_call(api_url(), key)
    rules_b = (DATA / "crew-rules/crew-rules_Sunday-15-Nov_roster-B.txt").read_text()
    rules_a = (DATA / "crew-rules/crew-rules_Saturday-14-Nov_roster-A.txt").read_text()
    cases = [
        ("T1", houses("house-notes_B1-B4.txt", ["B1", "B2", "B3", "B4"]), (DATA / "rosters/volunteer_roster_B.csv").read_text(), rules_b, SUNDAY, checks_t1),
        ("T2", houses("house-notes_B1-B4.txt", ["B1", "B2", "B3", "B4"]), (DATA / "rosters/volunteer_roster_A.csv").read_text(), rules_a, SATURDAY, checks_t2),
        ("T3", houses("house-notes_H1-H3_gas-test.txt", ["H1", "H2", "H3"]), None, rules_a, SATURDAY, checks_t3),
    ]
    passed = total = 0
    for run in range(1, args.runs + 1):
        for name, hs, roster, rules, settings, check in cases:
            t0 = time.time()
            a, p = run_case(call, hs, roster, rules, settings)
            results = check(a, p)
            extra = f", {sum(c['status'] == 'ready' for c in p['crews'])} ready crew(s), plan by {p['model']}" + (f" ({p['fallback_reason']})" if p and p.get("fallback_reason") else "") if p else ""
            print(f"\nRun {run} {name}: {round(time.time() - t0)} s{extra}")
            for label, ok in results.items():
                print(f"  {'PASS' if ok else 'FAIL'}  {label}")
            passed += sum(results.values())
            total += len(results)
    print(f"\nScore: {passed}/{total} checks passed ({100 * passed // total}%)")


if __name__ == "__main__":
    main()
