"""M7: hide phone, IC and email numbers before coordinator text reaches the AI (docs/v2/PLAN.md).

Amazon Bedrock Guardrails (ApplyGuardrail, the PiiGuardrail in infra/template.yaml) masks them as {PHONE}, {IC}, {EMAIL}.
If the guardrail call fails, the same patterns are masked here, so personal numbers never go to the model unmasked.
"""
import os
import re

import boto3
from botocore.config import Config

GUARDRAIL_ID = os.environ.get("GUARDRAIL_ID", "")
_bedrock = boto3.client("bedrock-runtime", config=Config(connect_timeout=3, read_timeout=10, retries={"max_attempts": 1})) if GUARDRAIL_ID else None
BLOCKED_MSG = "I can only help with post-flood clean-up planning. That request was blocked by the safety guardrail."


class GuardrailBlocked(ValueError):
    pass
TEXT_FIELDS = ("roster", "notes", "rules")  # what coordinators type or paste; AI outputs (job_cards, crew_plan) are not re-checked
# Same patterns as the guardrail's regexes, plus email (the guardrail uses its own EMAIL detector).
LOCAL = [("IC", re.compile(r"\b\d{6}-?\d{2}-?\d{4}\b")),
         ("PHONE", re.compile(r"(?:\+?60|\b0)1\d[- ]?\d{3,4}[- ]?\d{4}\b|(?:\+?60|\b0)[3-9]-?\d{3,4}[- ]?\d{4}\b")),
         # the look-behind starts a match only at the beginning of a word: without it a long text with no "@" takes seconds
         ("EMAIL", re.compile(r"(?<![\w.+-])[\w.+-]+@[\w-]+\.[\w.-]+"))]
TAGS = re.compile(r"\{(PHONE_MY|PHONE|IC|EMAIL)\}")


def _local(text):
    for tag, pattern in LOCAL:
        text = pattern.sub("{%s}" % tag, text)
    return text


def _is_blocked(resp):
    for a in resp.get("assessments") or []:
        if not isinstance(a, dict):
            continue
        if any(f.get("action") == "BLOCKED" for f in (a.get("contentPolicy") or {}).get("filters") or []):
            return True
        if any(t.get("action") == "BLOCKED" for t in (a.get("topicPolicy") or {}).get("topics") or []):
            return True
        wp = a.get("wordPolicy") or {}
        if any(w.get("action") == "BLOCKED" for w in (wp.get("customWords") or []) + (wp.get("managedWordLists") or [])):
            return True
        sip = a.get("sensitiveInformationPolicy") or {}
        if any(x.get("action") == "BLOCKED" for x in (sip.get("piiEntities") or []) + (sip.get("regexes") or [])):
            return True
    return False


def _guardrail(texts):
    resp = _bedrock.apply_guardrail(guardrailIdentifier=GUARDRAIL_ID, guardrailVersion="DRAFT", source="INPUT",
                                    content=[{"text": {"text": t}} for t in texts])
    if resp.get("action") != "GUARDRAIL_INTERVENED":
        return texts
    outs = [o.get("text", "") for o in resp.get("outputs", [])]
    if _is_blocked(resp):
        raise GuardrailBlocked(outs[0] if outs and outs[0] else BLOCKED_MSG)
    if len(outs) != len(texts):
        raise RuntimeError(f"guardrail returned {len(outs)} outputs for {len(texts)} texts")
    # the built-in PHONE detector and our PHONE_MY pattern both tag Malaysian numbers: "{PHONE}{PHONE_MY}" -> "{PHONE}"
    return [re.sub(r"(\{PHONE\})+", "{PHONE}", o.replace("{PHONE_MY}", "{PHONE}")) for o in outs]


def mask(texts):
    """Masked copies of texts, and how many personal numbers were hidden."""
    if not texts:
        return texts, 0
    try:
        out = _guardrail(texts) if _bedrock else [_local(t) for t in texts]
    except GuardrailBlocked:
        raise
    except Exception as e:  # noqa: BLE001 - never send the text unmasked
        print(f"Guardrail failed, masking locally: {type(e).__name__}")
        out = [_local(t) for t in texts]
    out = [_local(t) for t in out]  # belt and braces: anything the guardrail missed
    hidden = sum(len(TAGS.findall(o)) - len(TAGS.findall(t)) for t, o in zip(texts, out))
    return out, max(hidden, 0)


def mask_body(body):
    """Mask the coordinator's free text in a request body in place. Returns how many numbers were hidden."""
    slots = [(body, f) for f in TEXT_FIELDS if isinstance(body.get(f), str) and body[f].strip()]
    slots += [(m, "content") for m in body.get("messages") or [] if isinstance(m, dict) and isinstance(m.get("content"), str)]
    if isinstance(body.get("replan"), dict) and isinstance(body["replan"].get("instruction"), str):  # M9 re-plan instruction
        slots.append((body["replan"], "instruction"))
    out, hidden = mask([d[k] for d, k in slots])
    for (d, k), text in zip(slots, out):
        d[k] = text
    if hidden:
        print(f"PII: {hidden} personal number(s) hidden")
    return hidden
