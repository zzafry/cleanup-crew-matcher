# Cleanup Crew Matcher

**Team Z++ (IIUM) · AWS CendekiAwan 2026 · GovTech & Social Impact**

After a flood (*banjir*), an NGO coordinator has damaged houses, a list of volunteers and their own safety rules, and only a few hours to send the right people to the right house. Cleanup Crew Matcher turns **house photos, a volunteer roster and the NGO's safety SOP** into job cards, safety hand-offs, rule-checked volunteer teams and WhatsApp briefings. A coordinator approves every team. English and Bahasa Melayu.

- **Live app:** https://d11c2ml553pu64.cloudfront.net (try the demo without signing in)
- **Region:** AWS Asia Pacific (Malaysia), ap-southeast-5. All volunteers, places and data in the demo are made up.

## What the app does

1. **Inputs:** one photo and a line of notes per house, the volunteer roster (any file, or a photo of a paper list), the team rules, and the NGO's safety SOP (PDF or photo).
2. **Assess:** Amazon Bedrock writes a job card per house and lists hazards volunteers must not touch, each quoting the SOP clause word for word (code checks the quote is real).
3. **Team plan:** the AI proposes teams; **code** then re-checks every hard rule: age, certificates valid on the day, availability, one team per person, team size, structural damage, electrician and van needs. A team that breaks a rule is never "ready", and what is missing is listed as a gap.
4. **Approve & brief:** the coordinator ticks the teams; the app writes a WhatsApp briefing for each team leader.
5. **Ask:** what-if questions ("W02 can't come. What changes?"), or re-plan in one sentence; every rule is checked again.

Signed-in organisations also get a dashboard with a clean-up calendar, saved rosters, rules and programs, the stored SOP with its original file, an audit log, printing, and offline use on a phone.

## Safety by design

- **Rules in code, not only in the prompt:** `engine.py` re-checks every team; `sop.py` keeps only SOP quotes that really exist.
- **Never says a house is safe:** electrical, gas and structural hazards are handed to a licensed electrician, Bomba or JKR.
- **Two Bedrock Guardrails:** one masks phone, IC and email numbers before any text reaches the AI; one blocks prompt attacks and harmful requests in the chat.
- **A person decides:** nothing is sent until the coordinator approves a team, and every screen says the AI may be wrong.
- **Limits:** API key with 600 requests a day, input length limits, `maxTokens` and a time limit on every model call, an AWS budget with alerts.

Readiness: the Well-Architected checklist is **12 of 12 Must items Met** (review in [`docs/wa-review.md`](docs/wa-review.md)).

## How it is built

```
Phone / browser ──► CloudFront (HTTPS) ──► private S3 (the Vue app in web/)
      └── API Gateway (API key, 600 requests/day) ──► Lambda (Python 3.13) ──► Amazon Bedrock (Claude Haiku 4.5)
                    └── Cognito sign-in for /org          ├── Bedrock Guardrails (mask personal numbers, block attacks)
                                                          ├── DynamoDB (organisations, saved data, jobs)
                                                          ├── S3 (house photos deleted after 30 days; SOP files)
                                                          └── CloudWatch alarms ──► email to the team lead
```

Everything is serverless (nothing costs money while idle) and defined in one AWS SAM template, `infra/template.yaml`.

## Where things are

| Folder | What is in it |
|---|---|
| `web/` | **The app** (Vue 3 + TypeScript + Tailwind). Pages in `src/pages/`, wizard steps in `src/components/wizard/`, all screen text in `src/i18n/en.ts` and `ms.ts` |
| `backend/lambda/` | **The API** (Python): `app.py` routes requests, `v2.py` the AI steps, `prompts.py` every AI prompt, `engine.py` the rule checks, `org.py` signed-in data, `sop.py` SOP citations, `pii.py` privacy filter |
| `backend/tests/`, `web/tests/` | Unit tests (no AWS needed) |
| `backend/eval/` | Accuracy test against the live API (costs a few US cents per run) |
| `infra/template.yaml` | All AWS resources (SAM) |
| `scripts/deploy.sh` | Builds and deploys everything, and tags the deploy (team lead only) |
| `docs/` | Readiness review, model choice, permissions, Lab 1 prompt tests, module plan (`v2/PLAN.md`) |
| `.kiro/` | Kiro steering files and specs |
| `data/` | Demo and test data (photos, rosters, notes, rules) |

## Quick start

```bash
cd web
npm install
npm run dev        # http://localhost:5173
```

The pages open right away. To use the AI and sign-in from your computer you need two private settings files from the team lead; see [`CONTRIBUTING.md`](CONTRIBUTING.md#2-get-the-private-settings).

Tests:

```bash
node --test web/tests/*.test.ts                      # frontend logic
pip install boto3 -r backend/lambda/requirements.txt && python3 -m unittest discover backend/tests   # backend (the AI is faked)
cd web && npm run build                               # type check + build
```

## Deploy and roll back (team lead only)

Only the team lead deploys: the sandbox account is personal (see [`CONTRIBUTING.md`](CONTRIBUTING.md)).
You need the AWS CLI v2, the AWS SAM CLI and Node.js, plus `.env.local` in the repo root with `API_KEY_VALUE`.

**Redeploy** (about 5 minutes):

```bash
aws sso login --profile sandbox   # temporary credentials, no access keys stored
git checkout main && git pull
scripts/deploy.sh                 # SAM builds and deploys the backend, then builds the web app to S3 + CloudFront
```

The script prints the live link at the end. Then try the three typical uses (assess a house, build a team plan, ask the chat).

**Name the last working version.** `scripts/deploy.sh` tags each deploy (`deploy-YYYYMMDD-HHMM`) and pushes the tag. To tag by hand:

```bash
git tag deploy-YYYYMMDD-HHMM      # for example deploy-20261217-1015
git push origin deploy-YYYYMMDD-HHMM
```

**Roll back** to the last working version: check out its tag and deploy it, then go back to `main`.

```bash
git tag --list "deploy-*"         # newest last
git checkout deploy-20261217-1015
scripts/deploy.sh
git checkout main
```

## Data and privacy

What each part of the app is allowed to do in AWS, and why: [`docs/permissions.md`](docs/permissions.md).

All volunteer names in the demo data are made up. Use real house photos only with the residents' consent, without faces, number plates or house numbers. Never commit keys, passwords or personal data (see [`CONTRIBUTING.md`](CONTRIBUTING.md#5-rules)).

Real flood photos in the demo are from Wikimedia Commons (CC BY-SA); credits are in [`web/public/demo/real/CREDITS.md`](web/public/demo/real/CREDITS.md) and under each photo in the app.
