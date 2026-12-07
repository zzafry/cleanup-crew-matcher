"""SOP-grounded safety (docs/v2/PLAN.md M6). No vector database: the organisation's SOP is copied once into numbered
sections, then sent whole with each request (Bedrock prompt caching makes repeats cheap). The AI cites a section and a short
quote; code keeps a citation only if that quote really is in the SOP."""
import re

from app import BadRequest, arr, obj, S

MAX_CHARS = 100_000  # ~25k tokens: room for a long SOP and still well inside Claude's context
MAX_SECTIONS = 300

SCHEMA = obj(["title", "sections"], title=S, sections=arr(obj(["id", "title", "text"], id=S, title=S, text=S)))
PROMPT = """Copy this safety SOP (standard operating procedure) into its sections, word for word.
- id: the document's own section number (e.g. "3.2"); if it has no numbers, number the sections 1, 2, 3 in order.
- Keep each numbered subsection as its own section. title: its heading ("" if none). text: its full wording.
- Do not summarise, translate, reword, add or drop anything. Skip only cover pages, page numbers, headers and footers.
Answer by calling the sop tool."""

CITE = """The organisation's safety SOP is below. Hazard handling and hand-offs must follow it. For each hazard, if an SOP section
covers it, set sop_section to that section's id and sop_quote to a short exact quote (5-20 words, copied character for character)
from that section; otherwise leave both empty. Never cite a section that is not in the SOP."""
CHAT_CITE = """Follow the organisation's safety SOP below when it covers the question, and cite it like (SOP 3.2).
Never cite a section that is not in the SOP."""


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
