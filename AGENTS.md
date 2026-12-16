# Instructions for AI coding agents (Kiro, Claude Code, Codex, Cursor, Copilot)

Cleanup Crew Matcher: flood-relief volunteer crew matcher. Vue 3 web app (`web/`), Python Lambda backend on Amazon Bedrock
(`backend/lambda/`), one AWS SAM template (`infra/template.yaml`), region ap-southeast-5. Team Z++ (IIUM), AWS CendekiAwan 2026.

## 1. Read the readiness review before any code change

Read `docs/wa-review.md` first. It is the Well-Architected checklist result (IDs S1-S7, T1-T4, C1-C5, O1-O3)
used for the Day 2 readiness check.
- Name the checklist ID in your pull request when a change touches one.
- Never undo an item marked Met: HTTPS (S1), no secrets in Git (S4), model time limits and friendly errors (T1),
  API throttling and usage plan (T2), `maxTokens` on every model call (C2), no always-on resources (C3).

## 2. Work already in progress: do not redo it

| Item | Where | Status |
|---|---|---|
| S2 chat guardrail, S3 refuse empty input, O1 error alarms + email, T3 deploy tags | PR #29, branch `wip/wa-review-code-fixes` | Open, tests pass, waiting for the team lead to merge and deploy |
| O2 redeploy steps, T3 rollback steps, O3 Kiro spec | PR #27 | Merged |
| Plan for the above | `.kiro/specs/readiness-fixes/` | Tasks list what is left |
| C1 budget, O1 email confirmation, T4 screenshots | AWS console | Team lead only |

If you need to change `backend/lambda/app.py`, `backend/lambda/v2.py`, `infra/template.yaml` or `scripts/deploy.sh`
before PR #29 is merged, build on that branch or wait, so the two do not conflict.
Still open for anyone: S6 (add "AI suggestions may be wrong" to the disclaimer), C5 (log retention 7 days, stop logging raw AI
output at `app.py` "No tool output"), S7 (credential removal date, ask the team lead), O3 (prompts in one file).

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
