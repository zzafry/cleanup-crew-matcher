# Well-Architected review: Team Z++ (IIUM), Cleanup Crew Matcher

Date: 2026-12-17 10:13 · Commit: 223d805 (backend and infra same as deploy tag `deploy-20261216-2256`) · Account: ID ending 0028 (full ID left out, see AGENTS.md rules) · Region: ap-southeast-5

Reviewed by Kiro from the repository and the AWS account (profile `sandbox`, temporary SSO role from the event sandbox). Stack `cleanup-crew-matcher` is UPDATE_COMPLETE (last update 2026-12-16 22:54 MYT) and its resources match `infra/template.yaml`. Only read commands were run. Code paths are in `backend/lambda/` unless stated.

## Summary
- Must items: 12 of 12 Met · Passes: Yes
- Should items: 5 of 7 Met
- Since the last review: 3 improved, 0 got worse (C1, O1, S7: no code changed; the account check settled them)
- Live checks for 14.30: S1, S2, S3 (mentors try the app); T4 is run by the team

## Top 5 fixes
Only two items are open, both Should.
1. **T4: Record three typical uses** (Should, effort S)
   - Problem: There is no dated record yet. The live web app was uploaded 2026-12-16 22:56, before the "liquid glass" changes on `main`.
   - Fix: Choose whether to deploy `main` first. Then record assess a house, build a team plan and ask the chat, with the time showing.
2. **O3: Keep the prompts in one file** (Should, effort M)
   - Problem: The prompts are spread over `app.py`, `v2.py` and `sop.py`.
   - Fix: Move them to one file, for example `backend/lambda/prompts.py`, and import them from there.

Also needed to pass: none

## Safe
| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| S1 | Must | Met | CloudFront ViewerProtocolPolicy `redirect-to-https` (account and template.yaml:84) | Live check at 14.30 | same |
| S2 | Must | Met | Guardrail `cleanup-crew-matcher-chat` READY: PROMPT_ATTACK HIGH, 5 content filters; app.py:303 | Live check at 14.30 | same |
| S3 | Must | Met | Empty refused (app.py:179-185); 40,000 and 4,000 character limits | Live check at 14.30 | same |
| S4 | Must | Met | No AKIA/ASIA keys in history; `.env*` ignored (.gitignore:4) | - | same |
| S5 | Should | Met | Roles: scoped inline policies + AWSLambdaBasicExecutionRole; no `*` actions | - | same |
| S6 | Should | Met | "made by AI and may be wrong" (en.ts:66, ms.ts:68) | - | same |
| S7 | Should | Met | Temporary sandbox SSO role; `aws iam list-users` returns no users | - | improved |

## Stable
| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| T1 | Must | Met | app.py:22 read_timeout 22 s, 1 attempt; friendly 429/502 messages | - | same |
| T2 | Must | Met | Usage plan in account: 5 rps, burst 10, 600/day | - | same |
| T3 | Must | Met | Tag `deploy-20261216-2256` matches the deploy; rollback README:90-97 | - | same |
| T4 | Should | Unknown | No dated record after the final update | Record three uses with time | same |

## Cost-controlled
| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| C1 | Must | Met | "My Monthly Cost Budget": USD 15, no filters, email at 80%, 100% | - | improved |
| C2 | Must | Met | maxTokens: app.py:300, v2.py:253, v2.py:267 | - | same |
| C3 | Must | Met | No EC2, NAT gateways, RDS or load balancers in ap-southeast-5 | - | same |
| C4 | Should | Met | docs/model-choice.md: models, choice, reason | - | same |
| C5 | Should | Met | All 3 Lambda log groups at 7 days; AI text not logged | - | same |

## Documented
| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| O1 | Must | Met | 3 alarms (state OK) to topic `cleanup-crew-matcher-alerts`; email subscription confirmed | - | improved |
| O2 | Must | Met | README: purpose, diagram, redeploy steps (README:73-79) | - | same |
| O3 | Should | Partial | Spec in `.kiro/specs/readiness-fixes/`; prompts in three files | Move prompts to one file | same |

## Unknown items: what to show us
- T4: screenshots or a recording of three uses, with the time.
- C3: the sandbox role may not list provisioned throughput (`bedrock:ListProvisionedModelThroughputs` denied). No other always-on resources were found.

## Questions for the team
- S2: If the chat guardrail returns a setup error, `app.py:348-360` answers without it. Do you want that, or a refusal?
- T4: Will you deploy `main` before the 16.30 lock? `web/` changed after the last deploy.
- O3: `.kiro/specs/readiness-fixes/tasks.md` still shows tasks 2-6 open, but they look done. Can you tick them?

## History
| Date | Commit | Must Met | Should Met |
|---|---|---|---|
| 2026-12-17 10:13 | 223d805 | 12/12 | 5/7 |
| 2026-12-17 10:04 | 89e3a56 | 10/12 | 4/7 |
| 2026-12-16 15:54 | 425cc8a | 6/12 | 1/7 |
| 2026-12-16 15:30 | a05a851 | 6/12 | 1/7 |
