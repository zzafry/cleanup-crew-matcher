# Well-Architected review: Team Z++ (IIUM), Cleanup Crew Matcher

Date: 2026-12-17 22:20 · Commit: f8242f2 (`main`, tag `deploy-20261217-2137`) · Account: ID ending 0028 (full ID left out, see AGENTS.md rules) · Region: ap-southeast-5

Reviewed with Claude Code, following `.kiro/steering/wa-review.md`, from the repository and the team's evidence files. This computer has no AWS credentials, so no `aws` command was run. Rows marked **(account, 12:42)** keep the result of the 12:42 review, which did read the account, backed by the team's console screenshots. Code paths are in `backend/lambda/` unless stated.

What changed since the 21:39 review: **T4 was recorded** by the team on the live app (17 Dec 22:10-22:12, after the final 21:37 deploy). Assessing 3 houses took 8.7 s, building the team plan 13.7 s, and a chat what-if 3.5 s. Every API call returned HTTP 200. Evidence: three screenshots with the time and a timing log, kept outside the repo (`T4-1` to `T4-4` in the team's proof pack). No code changed.

## Summary
- Must items: 12 of 12 Met · Passes: Yes (C1, C3, O1 and S7 rest on the 12:42 account check)
- Should items: 7 of 7 Met
- Since the last review: 1 improved (T4 is Met), 0 got worse
- Spend: USD 8.83 of the USD 15 budget at 12:42; not re-read (T4 added about 1-2 US cents)
- Live checks for 14.30: S1, S2, S3 (mentors try the app); T4 is run by the team

## Top 5 fixes
Every item is Met. These follow-ups make the evidence stronger.
1. **C1, C3, O1, S7: Re-read the account** (Must, effort S)
   - Problem: these rest on the 12:42 check; spend and the 21:37 stack update were not re-read.
   - Fix: the team lead runs the read-only commands under "Unknown items".
2. **C3: EC2 screenshot in the right Region** (Must, effort S)
   - Problem: the team's EC2 screenshot shows us-east-1, not ap-southeast-5.
   - Fix: open EC2 Instances in Asia Pacific (Malaysia) and take a screenshot.
3. **C5: Say that SOP originals are kept** (Should, effort S)
   - Problem: SOP files under `sop/<org>/` stay until deleted (org.py:16); the privacy text does not say so.
   - Fix: one sentence in the README and the in-app privacy text, in `en.ts` and `ms.ts`.
4. **S2: Decide the guardrail fallback** (Must, effort S)
   - Problem: on a guardrail setup error, chat answers without the guardrail (app.py:291-299).
   - Fix: keep it on purpose and say so in the README, or refuse instead.
5. **O3: Tick the finished tasks** (Should, effort S)
   - Problem: `.kiro/specs/readiness-fixes/tasks.md` tasks 10 and 11 are still open.
   - Fix: tick them; both are done.

Also needed to pass: none

## Safe
| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| S1 | Must | Met | CloudFront `redirect-to-https` (template.yaml:84); live http 301 to https, 21:46 | Live check by mentors | same |
| S2 | Must | Met | Chat guardrail PROMPT_ATTACK HIGH (template.yaml:168-170), attached in app.py:229-240 | Decide the fallback (fix 4) | same |
| S3 | Must | Met | `text_field(..., required=True)` (app.py:107-122); live empty and over-long refused, 21:47 | - | same |
| S4 | Must | Met | No AKIA/ASIA keys in files or history; `.env*` ignored (.gitignore:4) | - | same |
| S5 | Should | Met | Scoped inline policies, no `*` actions (template.yaml:189-217, 244-260) | - | same |
| S6 | Should | Met | "made by AI and may be wrong" (en.ts:66, ms.ts:68); shown in T4 screenshots | - | same |
| S7 | Should | Met | Temporary SSO role (README:74); no IAM users (account, 12:42) | Re-check (fix 1) | same |

## Stable
| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| T1 | Must | Met | app.py:23 22 s, 1 attempt; v2.py:39 150 s inside 300 s worker | - | same |
| T2 | Must | Met | Usage plan 5 rps, burst 10, 600/day (template.yaml:381-386) | - | same |
| T3 | Must | Met | Tags up to `deploy-20261217-2137` (= `main`); rollback steps README:66-94 | Tag the next deploy | same |
| T4 | Should | Met | Assess 8.7 s, plan 13.7 s, chat 3.5 s; 22:10-22:12, after final deploy | - | improved |

## Cost-controlled
| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| C1 | Must | Met | Budget USD 15, email at 80% and 100% (account, 12:42) | Re-read spend (fix 1) | same |
| C2 | Must | Met | maxTokens on every model call: app.py:237, v2.py:212 and 235 | - | same |
| C3 | Must | Met | Serverless only, on-demand DynamoDB; no EC2 or NAT (account, 12:42) | Malaysia EC2 screenshot (fix 2) | same |
| C4 | Should | Met | docs/model-choice.md: models, choice, reason | - | same |
| C5 | Should | Met | 3 log groups at 7 days (template.yaml:281, 287, 363); no AI text logged | SOP privacy sentence (fix 3) | same |

## Documented
| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| O1 | Must | Met | 3 alarms to `cleanup-crew-matcher-alerts` (template.yaml:398-440); confirmed (account, 12:42) | Re-check (fix 1) | same |
| O2 | Must | Met | README: purpose, diagram, redeploy steps (README:66-86) | - | same |
| O3 | Should | Met | All 13 prompts in `prompts.py`; `test_prompts.py` OK; `.kiro/specs/` | Tick tasks 10, 11 (fix 5) | same |

## Unknown items: what to show us
- None open. To refresh the 12:42 account rows (read-only, team lead): `aws budgets describe-budgets`, `aws cloudwatch describe-alarms`, `aws sns list-subscriptions`, `aws ec2 describe-instances`, `aws iam list-users`, `aws cloudformation describe-stacks --stack-name cleanup-crew-matcher`.

## Questions for the team
- S2: Keep answering without the guardrail when it fails to load, or refuse?
- C1: Who watches for the 80% email (USD 12) during the demo?
- Lint (not a checklist item): `npm run lint` reports 530 style errors; fix, relax the rules, or leave?

## History
| Date | Commit | Must Met | Should Met |
|---|---|---|---|
| 2026-12-17 22:20 | f8242f2 | 12/12 | 7/7 |
| 2026-12-17 21:39 | f8242f2 | 12/12 | 6/7 |
| 2026-12-17 12:42 | 3045506 | 12/12 | 5/7 |
| 2026-12-17 10:13 | 223d805 | 12/12 | 5/7 |
| 2026-12-17 10:04 | 89e3a56 | 10/12 | 4/7 |
| 2026-12-16 15:54 | 425cc8a | 6/12 | 1/7 |
| 2026-12-16 15:30 | a05a851 | 6/12 | 1/7 |
