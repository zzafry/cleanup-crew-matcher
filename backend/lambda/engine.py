"""Hard rules checked by code (docs/v2/PLAN.md M3). Nothing here depends on the AI's judgement.

The AI only extracts facts (age, certificate expiry, availability) from the roster; these functions decide.
"""
from datetime import date

CERT_ROLES = ("first aider", "electrician")
LEADS = ("team leader", "first aider", "electrician")
WARN_ONLY = ("bulky_vehicle", "electrician")  # listed as gaps / hand-offs; the crew can still clean (crew rules 3 and 8)


def cert_status(cert, on):
    """(valid, note) for one certificate on the clean-up day. valid is None when the expiry is unknown."""
    if not cert:
        return None, "no certificate stated"
    if cert.get("expired_stated"):
        return False, f"stated as expired ({cert.get('text', '')})".replace(" ()", "")
    exp = cert.get("expires_on")
    if not exp:
        return None, "expiry not stated"
    try:
        d = date.fromisoformat(exp)
    except ValueError:
        return None, f"unreadable expiry '{exp}'"
    # Conservative: "valid until 2027" counts only up to 1 Jan 2027, "until Nov 2026" up to 1 Nov 2026.
    if cert.get("precision") == "year":
        d = date(d.year, 1, 1)
    elif cert.get("precision") == "month":
        d = d.replace(day=1)
    if d >= on:
        return True, f"valid until {exp} (clean-up {on.isoformat()})"
    return False, f"expires {exp}, before the clean-up on {on.isoformat()}"


def check_volunteer(v, s):
    """Apply the hard rules in settings s to one extracted volunteer."""
    on = date.fromisoformat(s["date"])
    reasons, blocked, question = [], False, None
    age, min_age = v.get("age"), s.get("min_age", 18)
    if age is None:
        question = "What is your age?"
        reasons.append("Age not stated: ask before assigning")
    elif not v.get("age_exact", True) and s.get("exact_age_required", True):
        question = f"Age is given as '{v.get('age_text', age)}'. What is your exact age?"
        reasons.append(f"Age given as '{v.get('age_text', age)}': confirm exact age before assigning")
    elif age < min_age:
        blocked = True
        reasons.append(f"Age {age} is under {min_age}")

    avail = v.get("available_for_session", "unclear")
    if avail == "no":
        blocked = True
        reasons.append(f"Not available for the whole session ({v.get('availability_text', '')})".replace(" ()", ""))
    elif avail != "yes":
        question = question or "Can you attend the whole session?"
        reasons.append(f"Availability unclear ({v.get('availability_text', 'not stated')}): ask before assigning")

    counts_as = []
    for role in v.get("roles", []):
        if role in CERT_ROLES:
            cert = next((c for c in v.get("certificates", []) if c.get("role") == role), None)
            ok, note = cert_status(cert, on)
            if ok:
                counts_as.append(role)
            else:
                reasons.append(f"Not counted as {role}: {note}")
        elif role in ("team leader", "driver"):
            counts_as.append(role)

    return {
        "id": v.get("id"), "name": v.get("name"),
        "can_be_assigned": not blocked and question is None,
        "needs_question": question if not blocked else None,
        "counts_as": counts_as,
        "vehicle": v.get("vehicle", "none"), "free_seats": v.get("free_seats"),
        "reasons": reasons or ["Meets every hard rule"],
    }


def possible_duplicates(volunteers):
    """Volunteers with the same first name, age and village: likely the same person entered twice."""
    groups = {}
    for v in volunteers:
        first = (v.get("name") or "").split()[0].strip(".").lower() if v.get("name") else ""
        key = (first, v.get("age"), (v.get("lives_in") or "").strip().lower())
        if first:
            groups.setdefault(key, []).append(v.get("id"))
    return [ids for ids in groups.values() if len(ids) > 1]


def guard_plan(plan, checks, houses, s):
    """Re-check every proposed crew against the hard rules. A crew that fails any check is never 'ready'."""
    by_id = {c["id"]: c for c in checks}
    seen = {}
    crews = plan.get("crews", [])
    gaps = plan.setdefault("gaps", [])
    for house_id in houses:  # every house gets an entry, even if the AI skipped it
        if not any(c.get("house_id") == house_id for c in crews):
            crews.append({"crew": "-", "house_id": house_id, "members": [], "status": "not_ready",
                          "transport": "", "missing": "No crew proposed for this house"})

    for crew in crews:
        house = houses.get(crew.get("house_id"), {})
        members = crew.get("members", [])
        results = []

        def check(name, ok, note):
            results.append({"check": name, "pass": bool(ok), "note": note})

        bad = [m["id"] for m in members if not by_id.get(m.get("id"), {}).get("can_be_assigned")]
        check("eligible", not bad, f"{', '.join(bad)} cannot be assigned" if bad else "every member passed the volunteer checks")

        wrong = [f"{m['id']} as {r}" for m in members for r in LEADS
                 if r in (m.get("role") or "").lower() and r not in by_id.get(m.get("id"), {}).get("counts_as", [])]
        check("roles", not wrong, f"not qualified: {', '.join(wrong)}" if wrong else "every role is backed by a valid qualification")

        twice = [m["id"] for m in members if m.get("id") in seen and seen[m["id"]] != crew.get("crew")]
        for m in members:
            seen.setdefault(m.get("id"), crew.get("crew"))
        check("one_crew_each", not twice, f"{', '.join(twice)} already in another crew" if twice else "no one is in two crews")

        size = s.get("max_crew_size")
        check("crew_size", not size or len(members) <= size, f"{len(members)} of max {size}" if size else "no limit set")

        for role in s.get("required_roles", []):
            has = any(role in (m.get("role") or "").lower() and role in by_id.get(m.get("id"), {}).get("counts_as", []) for m in members)
            check(f"has_{role.replace(' ', '_')}", has, f"valid {role} present" if has else f"no valid {role}")

        if s.get("structural_not_ready") and "structural" in house.get("hazards", ()):
            check("structural", False, "possible structural damage: Not ready until checked")
        if s.get("electrical_needs_electrician") and "electrical" in house.get("hazards", ()):
            has = any("electrician" in by_id.get(m.get("id"), {}).get("counts_as", []) for m in members)
            check("electrician", has, "licensed electrician in crew" if has else "electrical hazard: hand off to a licensed electrician")
            if not has:
                gaps.append({"house_id": crew.get("house_id"), "what_is_needed": "A licensed electrician for the electrical hazard (volunteers must not touch it)"})
        if s.get("bulky_needs_vehicle") and house.get("bulky"):
            has = any(by_id.get(m.get("id"), {}).get("vehicle") in ("van", "lorry") for m in members)
            check("bulky_vehicle", has, "van or lorry in crew" if has else "bulky waste and no van or lorry")
            if has:  # the crew already brings a van or lorry: drop the AI's gap for it
                plan["gaps"] = gaps = [g for g in gaps if not (g.get("house_id") == crew.get("house_id") and any(w in g.get("what_is_needed", "").lower() for w in ("van", "lorry")))]
            if not has and not any(g.get("house_id") == crew.get("house_id") and "lorry" in g.get("what_is_needed", "").lower() for g in gaps):
                gaps.append({"house_id": crew.get("house_id"), "what_is_needed": "A van or lorry for bulky waste"})

        crew["code_checks"] = results
        failed = [r["note"] for r in results if not r["pass"] and r["check"] not in WARN_ONLY]
        if failed and crew.get("status") == "ready":
            crew["status"] = "not_ready"
            crew["missing"] = "; ".join(failed) + (f". {crew['missing']}" if crew.get("missing") else "")
    plan["crews"] = crews
    return plan
