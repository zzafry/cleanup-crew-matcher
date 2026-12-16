"""Crew summary for the coordinator chat, counted by code (Lab 1 follow-up, docs/prompt-tests.md).

The chat got counts and lists wrong when it read the raw crew plan JSON: "B1 is full (4 of 4)" with a maximum of 5,
"no transport space" (copied from the planning AI's own transport note), and a Not ready house left out of
"which houses are not ready?". Code counts members, places and seats once and puts the result first, so the model
reads the numbers instead of working them out.
"""
import json

# What the chat may read from the crew plan. Run details (which model built the plan, why it fell back, how long it took)
# are not about the plan: the chat read "model": "Claude Haiku 4.5" and answered "the crew plan data shows I'm Claude
# Haiku 4.5". An allow-list, so a field added to the plan later reaches the chat only if someone adds it here.
CHAT_PLAN_FIELDS = ("volunteer_checks", "possible_duplicates", "crews", "gaps", "replan")


def chat_plan(plan_text):
    """The crew plan JSON with only the fields the chat needs. Text that is not a JSON object is returned unchanged."""
    try:
        plan = json.loads(plan_text)
    except (TypeError, ValueError):
        return plan_text
    if not isinstance(plan, dict):
        return plan_text
    return json.dumps({k: plan[k] for k in CHAT_PLAN_FIELDS if k in plan}, ensure_ascii=False)


OWN_TRANSPORT =("car", "van", "lorry", "motorbike", "bicycle")
SEATS = ("car", "van", "lorry")  # vehicles that can carry passengers


def crew_summary(plan_text, max_size=None):
    """Plain-text summary of a crew plan (the JSON string the page sends). Empty if the plan cannot be read."""
    try:
        plan = json.loads(plan_text)
    except (TypeError, ValueError):
        return ""
    if not isinstance(plan, dict) or not isinstance(plan.get("crews"), list):
        return ""
    checks = {v.get("id"): v for v in plan.get("volunteer_checks") or [] if isinstance(v, dict)}
    crews = [c for c in plan["crews"] if isinstance(c, dict)]
    limit = max_size if isinstance(max_size, int) and max_size > 0 else None

    lines = []
    for c in crews:
        members = [m for m in c.get("members") or [] if isinstance(m, dict)]
        ready = c.get("status") == "ready"
        size = f"{len(members)} of max {limit} members ({limit - len(members)} place(s) free)" if limit else f"{len(members)} members"
        who = ", ".join(f"{m.get('name') or m.get('id')} ({m.get('id')}, {m.get('role') or 'member'})" for m in members) or "nobody"
        vehicles = [checks.get(m.get("id"), {}) for m in members]
        seats = sum(v.get("free_seats") or 0 for v in vehicles if v.get("vehicle") in SEATS)
        riders = sum(1 for v in vehicles if v.get("vehicle") not in OWN_TRANSPORT)
        line = (f"- {c.get('crew') or 'Crew'} for house {c.get('house_id')}: {'READY' if ready else 'NOT READY'}. {size}. "
                f"{'Members' if ready else 'Proposed members (not sent)'}: {who}. "
                f"Seats: {seats} free in members' vehicles, {riders} member(s) need a seat, {max(seats - riders, 0)} seat(s) left.")
        if not ready and c.get("missing"):
            line += f" Missing: {c['missing']}"
        lines.append(line)

    in_ready = {m.get("id") for c in crews if c.get("status") == "ready" for m in c.get("members") or [] if isinstance(m, dict)}
    free = [f"{v.get('name')} ({i}{', ' + ', '.join(v['counts_as']) if v.get('counts_as') else ''})"
            for i, v in checks.items() if v.get("can_be_assigned") and i not in in_ready]
    not_ready = [str(c.get("house_id")) for c in crews if c.get("status") != "ready"]
    ready_houses = [str(c.get("house_id")) for c in crews if c.get("status") == "ready"]
    return "\n".join([
        "Counted by code from the crew plan. Use these numbers and lists; do not recount them from the plan.",
        f"Ready houses: {', '.join(ready_houses) or 'none'}. Not ready houses: {', '.join(not_ready) or 'none'}.",
        *lines,
        "A NOT READY crew is only a proposal: its members are not sent and can still be placed elsewhere.",
        f"Volunteers who can be assigned and are not in a ready crew: {', '.join(free) or 'none'}.",
    ])
