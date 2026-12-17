# Instructions for AI coding agents (Kiro, Claude Code, Codex, Cursor, Copilot)

Cleanup Crew Matcher: flood-relief volunteer crew matcher. Vue 3 web app (`web/`), Python Lambda backend on Amazon Bedrock
(`backend/lambda/`), one AWS SAM template (`infra/template.yaml`), region ap-southeast-5. Team Z++ (IIUM), AWS CendekiAwan 2026.

## 1. Read the readiness review before any code change

Read `docs/wa-review.md` first. It is the Well-Architected checklist result (IDs S1-S7, T1-T4, C1-C5, O1-O3)
used for the Day 2 readiness check.
- Name the checklist ID in your pull request when a change touches one.
- Never undo an item marked Met: HTTPS (S1), no secrets in Git (S4), model time limits and friendly errors (T1),
  API throttling and usage plan (T2), `maxTokens` on every model call (C2), no always-on resources (C3).

## 2. Work done and still open: do not redo it

| Item | Where | Status |
|---|---|---|
| S2 chat guardrail, S3 refuse empty input, O1 error alarms + email, T3 deploy tags, S5 scoped permissions, S6 AI notice, C5 7-day logs | PR #29 | Merged and deployed (tag `deploy-20261216-2256`) |
| O2 redeploy steps, T3 rollback steps, O3 Kiro spec | PR #27 | Merged |
| C1 budget, O1 email confirmation, S7 temporary sign-in | AWS account | Met (review 2026-12-17 10:13) |
| O3 prompts in one file | `backend/lambda/prompts.py` | Done; the review needs a re-run to mark it Met |
| T4 three typical uses with the time | Team, 16:15-16:30 on Day 2 | Open |
| Plan and task list | `.kiro/specs/readiness-fixes/` | Tasks show what is left |

Every AI prompt lives in `backend/lambda/prompts.py`. Do not put a new prompt in another file:
`backend/tests/test_prompts.py` fails on long text constants elsewhere and on any change to a prompt's wording.

## 3. Team rules (from CONTRIBUTING.md)

- Do not deploy and do not run AWS commands: only the team lead deploys (`scripts/deploy.sh`).
- Live AI calls spend the team's USD 20 budget. Do not call the live API in loops, and do not run
  `backend/eval/run_eval.py` unless the team lead asks.
- Never commit secrets or personal data: no `.env.local`, API keys, passwords, AWS account IDs, real names or phone numbers.
- Keep safety rules in code, not only in prompts: `engine.py`, `hazard_floor` (v2.py), `sop.verify` and `summary.py`
  re-check what the AI returns. Do not move a hard rule into a prompt.
- Plain English in user-facing text, with a Bahasa Melayu version in `web/src/i18n/ms.ts`.

## 4. Before you open a pull request

```bash
python3 -m unittest discover backend/tests      # needs: pip install boto3 -r backend/lambda/requirements.txt
node --test web/tests/*.test.ts
cd web && npm run build
```
