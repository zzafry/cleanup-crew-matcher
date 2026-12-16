# Cleanup Crew Matcher

**Team Z++ (IIUM) · AWS CendekiAwan 2026 · GovTech & Social Impact**

> **Contributors:** read [`docs/wa-review.md`](docs/wa-review.md) (the readiness review and open fixes) and [`CONTRIBUTING.md`](CONTRIBUTING.md) before you change code.

After a flood (*banjir*), an NGO coordinator has damaged houses, a list of volunteers and their own safety rules. Cleanup Crew Matcher turns **house photos, a volunteer roster and the NGO's rules** into job cards, safety hand-offs, rule-checked volunteer teams and WhatsApp briefings. A coordinator approves every team. English and Bahasa Melayu.

- **Live app:** ask the team lead for the link (it is in the submission, not in this repo)
- **Stage 1 (PartyRock):** https://partyrock.aws/u/imanzafri/8_6Tgd6bg/Cleanup-Crew-Matcher
- **New here? Read [`CONTRIBUTING.md`](CONTRIBUTING.md) first.**

## What the app does

1. **Inputs:** one photo and a line of notes per house, the volunteer roster (any file, or a photo of a paper list), the team rules, and optionally the NGO's safety SOP.
2. **Assess:** the AI writes a job card per house and lists hazards volunteers must not touch, each quoting the SOP rule that applies.
3. **Team plan:** the AI proposes teams; **code** then re-checks every hard rule (age, certificates, availability, one team per person, structural damage). A team that breaks a rule is never "ready".
4. **Approve & brief:** the coordinator approves teams; the app writes a WhatsApp message for each.
5. **Ask:** what-if questions ("W02 can't come. What changes?"), or re-plan in one sentence.

Signed-in organisations also get saved rosters, rules and operations, an audit log, printing, and offline use on a phone.

## How it is built

```
Phone / browser ──► CloudFront ──► private S3 (the Vue app in web/)
      └── API Gateway (API key, 600 requests/day) ──► Lambda (Python 3.13) ──► Amazon Bedrock (Claude Haiku 4.5)
                    └── Cognito sign-in for /org          ├── DynamoDB (organisations, saved data, jobs)
                                                          ├── S3 (house photos, deleted after 30 days)
                                                          └── Bedrock Guardrails (masks phone, IC and email; blocks prompt attacks and harmful content)
```

Everything runs in **AWS Asia Pacific (Malaysia), ap-southeast-5**, defined in one AWS SAM template.

## Where things are

| Folder | What is in it |
|---|---|
| `web/` | **The app** (Vue 3 + TypeScript + Tailwind). Pages in `src/pages/`, wizard steps in `src/components/wizard/`, all screen text in `src/i18n/en.ts` and `ms.ts` |
| `backend/lambda/` | **The API** (Python): `app.py` routes requests, `v2.py` the AI steps, `prompts.py` all system prompts, `engine.py` the rule checks, `org.py` signed-in data, `sop.py` SOP citations, `pii.py` privacy and safety guardrail filter |
| `backend/tests/`, `web/tests/` | Unit tests (no AWS needed) |
| `backend/eval/` | Accuracy test against the live API (costs a few US cents per run) |
| `infra/template.yaml` | All AWS resources (SAM) |
| `scripts/deploy.sh` | Builds and deploys everything (team lead only) |
| `docs/v2/PLAN.md` | What each module (M0–M12) does and its status |
| `data/`, `tests/` | Demo data and the manual test checklists from Stage 1 |
| `frontend/`, `screenshots/`, `docs/partyrock-*` | Stage 1 / first web version, kept for reference (not deployed) |
| `docs/history/` | Old planning notes (Stage 2 v1) |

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

## How to redeploy

Team lead only (requires AWS CLI, AWS SAM CLI, Node.js 22+, and the sandbox SSO profile):

1. Copy `.env.example` to `.env.local` and set `API_KEY_VALUE` (and optional `ALARM_EMAIL` for CloudWatch Lambda error alerts).
2. Sign in with SSO and deploy both backend and frontend:
   ```bash
   aws sso login --profile sandbox
   scripts/deploy.sh
   ```
3. If `ALARM_EMAIL` was set for the first time, open the AWS SNS email and click **Confirm subscription**.

## Rollback

Every verified deployment is saved as a Git tag on GitHub (for example `v1-day2`, tagged via `git tag -a v1-day2 -m "Day 2 working release" && git push origin v1-day2`). To roll back to the last working version, run:

```bash
git checkout v1-day2 && scripts/deploy.sh
```

## Deployment credentials

Deployments use short-lived AWS SSO credentials held by the team lead only (no IAM users and no long-lived access keys in GitHub or on laptops). Access is scoped to the AWS CendekiAwan sandbox lease and is removed automatically when the event ends (17 Dec 2026 / 30-day sandbox lease expiry).

## Data and privacy

All volunteer names in the demo data are made up. Use real house photos only with the residents' consent, without faces, number plates or house numbers. Never commit keys, passwords or personal data (see [`CONTRIBUTING.md`](CONTRIBUTING.md#5-rules)).

Real flood photos in the demo are from Wikimedia Commons (CC BY-SA); credits are in [`web/public/demo/real/CREDITS.md`](web/public/demo/real/CREDITS.md) and under each photo in the app.
