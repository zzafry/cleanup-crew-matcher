# Design: readiness fixes

| Requirement | Change | Files |
|---|---|---|
| 1 (S2) | A second guardrail, `ChatGuardrail`: PROMPT_ATTACK (input HIGH), HATE, INSULTS, SEXUAL, MISCONDUCT (MEDIUM), VIOLENCE (LOW, because clean-up talk names injuries and collapse). Passed as `guardrailConfig` on the chat Converse call; the latest question is wrapped in `guardContent`, so our own prompt and data are not checked. `PiiGuardrail` stays separate, so notes and rosters are masked, never blocked. If the guardrail itself errors (set-up error only), the chat answers without it; the CHAT prompt still keeps it on task. | `infra/template.yaml`, `backend/lambda/app.py` |
| 2 (S3) | `text_field(body, key, required=True)` raises `BadRequest` with a plain message. Required: notes or a photo (assess), roster (plan). | `backend/lambda/app.py`, `backend/lambda/v2.py` |
| 3 (O1) | SNS topic + email subscription (only when `AlertEmail` is set) + 3 CloudWatch alarms: API Gateway 5XXError >= 3 in 5 min; Lambda Errors >= 1 for CrewFunction and WorkerFunction. | `infra/template.yaml`, `scripts/deploy.sh`, `.env.example` |
| 4 (T3) | `deploy.sh` tags HEAD `deploy-YYYYMMDD-HHMM` and pushes the tag, only when backend/, infra/ and web/ have no uncommitted changes. | `scripts/deploy.sh` |

Cost: 3 alarms about USD 0.30 a month; guardrail checks only the chat question (short text).
Risk: the prompt-attack filter may block a normal question that says "ignore"; test re-plan wording before the demo.
