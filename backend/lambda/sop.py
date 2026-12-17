"""SOP-grounded safety (docs/v2/PLAN.md M6). No vector database: the organisation's SOP is copied once into numbered
sections, then sent whole with each request (Bedrock prompt caching makes repeats cheap). The AI cites a section and a short
quote; code keeps a citation only if that quote really is in the SOP."""
import re

from app import BadRequest, arr, obj, S
import prompts

# O3: every AI prompt is in prompts.py. Kept under these names because v2.py and app.py read sop.PROMPT, sop.CITE, sop.CHAT_CITE.
PROMPT, CITE, CHAT_CITE = prompts.SOP_PROMPT, prompts.SOP_CITE, prompts.SOP_CHAT_CITE

MAX_CHARS = 100_000  # ~25k tokens: room for a long SOP and still well inside Claude's context
MAX_SECTIONS = 300

SCHEMA = obj(["title", "sections"], title=S, sections=arr(obj(["id", "title", "text"], id=S, title=S, text=S)))


def read(body):
    """The SOP sent with a request ({title, sections}), validated. None if there is none."""
    sop = body.get("sop")
    if not sop:
        return None
    sections = sop.get("sections") if isinstance(sop, dict) else None
    if not isinstance(sections, list) or not 1 <= len(sections) <= MAX_SECTIONS or not all(
            isinstance(x, dict) and all(isinstance(x.get(k), str) for k in ("id", "title", "text")) for x in sections):
        raise BadRequest("'sop' must have 1 to 300 sections, each with id, title and text.")
    if sum(len(x["text"]) + len(x["title"]) for x in sections) > MAX_CHARS:
        raise BadRequest("The SOP is too long. Keep the safety sections only (about 40 pages at most).")
    return {"title": str(sop.get("title") or "Safety SOP")[:200], "sections": sections}


def as_text(sop):
    return f"## Organisation safety SOP: {sop['title']}\n\n" + "\n\n".join(f"Section {x['id']} {x['title']}\n{x['text']}" for x in sop["sections"])


def _norm(s):
    s = s.lower().replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    return re.sub(r"\s+", " ", s).strip(" .\"'")


def verify(hazards, sop):
    """Keep a hazard's SOP citation only if its quote is in the SOP. Fixes the section id when the quote is in another section."""
    texts = {x["id"].strip().lstrip("§"): _norm(f"{x['title']} {x['text']}") for x in (sop or {}).get("sections", [])}
    claimed = sum(1 for h in hazards if h.get("sop_section") or h.get("sop_quote"))
    for h in hazards:
        section, quote = str(h.get("sop_section") or "").strip().lstrip("§").removeprefix("Section ").strip(), _norm(str(h.get("sop_quote") or ""))
        found = None
        if sop and len(quote) >= 8:
            found = section if quote in texts.get(section, "") else next((k for k, t in texts.items() if quote in t), None)
        h["sop_section"], h["sop_quote"] = (found, str(h["sop_quote"]).strip()) if found else ("", "")
    if sop:
        print(f"SOP citations: {len(hazards)} hazards, {claimed} cited, {sum(1 for h in hazards if h['sop_section'])} kept")
    return hazards
