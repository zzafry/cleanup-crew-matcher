---
inclusion: always
---

# Tech stack

## Frontend (`web/`)

- Vue 3 (Composition API, `<script setup>`), TypeScript ~5.8, Vite 6, Tailwind CSS 4, Pinia, vue-router 4 (hash history,
  because S3 + CloudFront have no SPA rewrites), vue-i18n 11.
- AWS Amplify 6 + `@aws-amplify/ui-vue` for Cognito sign-in.
- `vite-plugin-pwa` (Workbox) for offline use; `marked` + `dompurify` for chat markdown; `heic-to` (pinned) loaded on demand.
- Lint: `oxlint` with the local plugin in `web/tools/oxlint/anti-slop/`.
- One API call shape: `api(task, body, language)` in `web/src/lib/api.ts` POSTs `{ task, language, ...body }`.
  In dev it goes through the Vite proxy `/api`, so the API key never reaches the browser.

## Backend (`backend/lambda/`)

- Python 3.13 on AWS Lambda, plain `boto3`. Only extra dependency: `pypdf` (`requirements.txt`).
- Amazon Bedrock **Converse API**, Claude Haiku 4.5 (`MODEL_ID`, cross-region `global.` profile).
  Sonnet 5.5 through the program gateway is built but **off** (`PlanModel=none`) because the gateway's 2,048-token cap
  cuts off crew plans.
- Structured answers use a **forced tool** (`toolConfig` + `toolChoice`) with a JSON schema, so the page gets JSON.
  Chat is the only free-text task.
- Every model call sets `maxTokens` (C2) and `temperature: 0.2`. Do not set `topP` with `temperature` on Haiku 4.5.
  Check `stopReason == "max_tokens"` and turn it into a friendly error.
- Time limits (T1): the page-request client uses `read_timeout=22`, 1 attempt (API Gateway cuts at 29 s, Lambda at 25 s).
  The background worker client uses `read_timeout=150` (worker Lambda timeout 300 s).
- Bedrock Guardrails: `PiiGuardrail` masks phone, IC and email on input (`pii.py`, with a local regex fallback);
  a chat guardrail with PROMPT_ATTACK filtering (S2).
- Bedrock prompt caching: the SOP goes before a `cachePoint` block so repeat calls read it from cache.

## AWS (one SAM template: `infra/template.yaml`, region ap-southeast-5)

CloudFront + private S3 (web app) · API Gateway with API key and usage plan (5 rps, burst 10, 600/day) on `/invoke`
and Cognito authoriser on `/org` · Lambda `app.handler`, `app.worker`, `presignup.handler` · DynamoDB single table ·
private S3 photo bucket (30-day expiry) · Cognito user pool · CloudWatch logs (7 days), 3 alarms → SNS email.
No EC2, NAT gateways, OpenSearch or provisioned throughput (C3).

## Commands

```bash
# Setup
cd web && npm install
pip install boto3 -r backend/lambda/requirements.txt

# Run locally (AI and sign-in need the private .env.local files from the team lead)
cd web && npm run dev                          # http://localhost:5173

# Before every pull request (all three must pass)
python3 -m unittest discover backend/tests     # backend; Bedrock and AWS are faked
node --test web/tests/*.test.ts                # frontend logic; needs Node 22.18+ (runs .ts directly)
cd web && npm run build                        # vue-tsc type check + production build

cd web && npm run lint                         # oxlint
```

## Never run

- `scripts/deploy.sh`, `sam deploy`, or any `aws` command. Only the team lead deploys.
- `backend/eval/run_eval.py` or live AI calls in loops (they spend the team's budget) unless the team lead asks.

## Conventions

- Backend tests: `unittest`, one `backend/tests/test_<module>.py` per module, no AWS access, env vars set with
  `os.environ.setdefault` before import.
- Frontend tests: `node:test` on pure logic in `web/src/lib/`, files named `web/tests/<name>.test.ts`.
- Secrets only in git-ignored `.env.local` (repo root: `API_KEY_VALUE`, `ALERT_EMAIL`; `web/.env.local`: API URL and
  Cognito IDs). `.env*` is ignored. Never commit keys, account IDs or personal data.
- Comments explain *why* and cite the module or checklist ID (for example `# C5 (docs/wa-review.md)`, `# M7`).
