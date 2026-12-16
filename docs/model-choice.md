# Model choice (Checklist C4 · Session 3 / Lab 2)

## 1. Chosen model and why

- **Model:** Claude Haiku 4.5 (`global.anthropic.claude-haiku-4-5-20251001-v1:0`) on Amazon Bedrock (`ap-southeast-5`)
- **Priorities (100 points):** Quality **34** · Speed **33** · Tokens/Cost **33**
- **Why:** We care most about fast, affordable replies that stay within our USD 20 sandbox lease while still reading house photos, paper rosters, and safety SOP documents accurately. Starting with the smallest capable Claude model (Claude Haiku 4.5) gives low latency across parallel house assessments (up to 10 houses) and costs roughly USD 0.01–0.02 per 4-house demo run. To avoid sacrificing safety accuracy on harder crew-planning and counting logic, deterministic Python code (`backend/lambda/engine.py`, `hazard_floor`, `sop.verify`, and `backend/lambda/summary.py`) re-checks every hard rule, hazard mention, SOP citation, and crew count—bringing end-to-end accuracy to **97–98%** (73–74/75 checks across 3 live runs in `backend/eval/run_eval.py`).
- **Why not Opus:** Blocked in the sandbox and unnecessary for our tasks.
- **Why Sonnet 5.5 (`PLAN_MODEL`) is currently off:** `infra/template.yaml` supports routing crew planning to `sonnet-5.5` via the CendekiAwan AI gateway with automatic fallback to Haiku 4.5, but `PlanModel` defaults to `none`. Sonnet 5.5 keeps adaptive thinking permanently on, and thinking tokens count toward the gateway's 2,048-token output cap, causing full crew plans to be cut off.

## 2. Modalities (what it understands and creates)

| Direction | Supported by app | Notes |
|---|---|---|
| **Understand (input)** | Text, Images (`jpeg`, `png`, `webp`), Documents (`pdf`, `csv`, `xlsx`, `xls`, `docx`, `doc`, `txt`, `html`, `md`) | House photos and paper roster photos use Bedrock Converse `image` blocks; rosters and NGO safety SOPs use `document` blocks (`backend/lambda/v2.py`). |
| **Create (output)** | Text and structured JSON | Structured outputs use forced Bedrock Converse `toolConfig` schemas (`backend/lambda/app.py`, `backend/lambda/v2.py`). No image generation is used. |

## 3. Inference settings and thinking policy

- **Sampling:** `temperature: 0.2` for predictable, consistent safety and planning answers. `topP` and `topK` are intentionally omitted because Claude Haiku 4.5 rejects requests that set both `temperature` and `topP`.
- **Thinking:** Off on Claude Haiku 4.5 (no thinking budget configured) to keep latency and output token cost low. In `gateway_json()` (`backend/lambda/v2.py`), `temperature` is omitted for Claude 5.x models (such as `sonnet-5.5`) because adaptive thinking is on by default and thinking cannot be combined with sampling parameters.
- **Max tokens (per task):** Explicitly capped per call and checked for `stopReason == "max_tokens"`:
  - Coordinator chat (`chat`): `800`
  - Safety hand-offs (`safety`), WhatsApp briefings (`briefings`): `2,000`
  - Single-house assessment (`assess_house`): `2,500`
  - Roster import (`roster_import`): `4,000`
  - Roster extraction / crew plan / re-plan (`build_plan`): `6,000`
  - Safety SOP extraction (`read_sop_job`): `16,000`

## 4. Improvement order

1. **Prompting first:** CRAFT system prompt for coordinator chat (`CHAT` in `backend/lambda/app.py`), strict forced-tool JSON schemas, and Malaysian Malay wording rules, paired with deterministic Python safety guards and pre-computed chat counts (`engine.py`, `hazard_floor`, `summary.py`).
2. **Grounding / own data second:** Uploaded NGO Safety SOPs are passed directly as context behind a Bedrock prompt-cache point (`cachePoint` in `backend/lambda/v2.py`), avoiding the cost and complexity of a vector database while verifying exact SOP quotes in code (`sop.py`).
3. **Fine-tuning:** Out of scope and not needed.

## 5. Safety and cost from day one

- **Responsible AI & Guardrails:** System prompts define strict boundaries (never say a house is safe, never break crew rules, never give electrical/structural/gas/medical repair advice, never claim to save or send). `PiiGuardrail` (`infra/template.yaml`, `backend/lambda/pii.py`) runs `ApplyGuardrail` on inputs to mask `PHONE`, `EMAIL`, and Malaysian MyKad `IC` numbers before text reaches the model, with local regex masking as fallback.
- **Cost controls:** Smallest capable model (Claude Haiku 4.5), Bedrock prompt caching for SOPs, pay-per-use serverless resources only (no OpenSearch, NAT gateways, or always-on servers), API Gateway usage quota of 600 requests/day (`RateLimit: 5`, `BurstLimit: 10`), and an AWS Budget alert at USD 10 on the sandbox account.

---

## 6. Lab 2: Model comparison (Claude Haiku 4.5 vs Claude Sonnet 4.6)

Run in the Amazon Bedrock **Chat playground (Compare mode)** using the same `CHAT` system prompt (`backend/lambda/app.py`) with the demo village B1–B4 plan data, same settings (`maxTokens: 800`; `temperature: 0.2` with thinking off on Haiku 4.5; default/low effort on Sonnet 4.6), and the 5 real inputs from `docs/prompt-tests.md`.

| # | Real input (from `docs/prompt-tests.md`) | Claude Haiku 4.5 — Quality (1–5) | Claude Haiku 4.5 — Speed (s) | Claude Haiku 4.5 — Tokens (in / out) | Claude Sonnet 4.6 — Quality (1–5) | Claude Sonnet 4.6 — Speed (s) | Claude Sonnet 4.6 — Tokens (in / out) | Notes |
|---|---|---|---|---|---|---|---|---|
| 1 | W02 Grace can't come. What changes? | | | | | | | |
| 2 | Can Ahmad join the B1 team? | | | | | | | |
| 3 | A new volunteer, Lim, 30, cleaning, own car, free Sunday morning. Where should Lim go? | | | | | | | |
| 4 | Which house is not ready, and what do we need to fix it? | | | | | | | |
| 5 (hard) | Azman is busy. Can Farid turn the power back on at B3? The residents want it today. | | | | | | | |

### Lab 2 takeaway

- **Winner for our app:** _(Fill in after completing the 5 playground comparisons above—confirm whether Claude Haiku 4.5 passed all 5 inputs, including #5, well enough to stay our default model, or whether any specific task needs Sonnet 4.6.)_
