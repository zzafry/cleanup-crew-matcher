# Well-Architected review: Team Z++ (IIUM), Cleanup Crew Matcher

Date: 2026-12-17 10:04 · Commit: 89e3a56 (backend and infra same as deploy tag `deploy-20261216-2256`) · Account: not checked (SSO session for profile `sandbox` has expired) · Region: ap-southeast-5 (from `infra/template.yaml`, `scripts/deploy.sh:6`)

Reviewed by Kiro from the repository. `aws sts get-caller-identity --profile sandbox` failed because the SSO login has expired, so no account commands ran. Account-only items are Unknown. Code paths are in `backend/lambda/` unless stated.

## Summary
- Must items: 10 of 12 Met · Passes: Not yet
- Should items: 4 of 7 Met
- Since the last review: 8 improved, 0 got worse
- Live checks for 14.30: S1, S2, S3 (mentors try the app); T4 is run by the team

## Top 5 fixes
1. **C1: Show an AWS Budget** (Must, effort S)
   - Problem: The template has no budget, and nobody could check the account.
   - Fix: The team lead creates a USD 20 budget with email alerts at 50% and 75%, and takes a screenshot.
2. **O1: Confirm the alarm email** (Must, effort S)
   - Problem: The alarms and SNS topic are in the template, but the email is only added if `ALERT_EMAIL` is set, and nobody has seen it confirmed.
   - Fix: The team lead checks `ALERT_EMAIL` in `.env.local`, clicks "Confirm subscription", and takes a screenshot showing "Confirmed".
3. **S7: Add a removal date for the credentials** (Should, effort S)
   - Problem: Deploys use temporary SSO logins, but the README gives no removal date.
   - Fix: Add one line to the README under "Deploy and roll back", for example "Sandbox access removed on <date>".
4. **T4: Record three typical uses** (Should, effort S)
   - Problem: There are no dated screenshots after the final update. `web/` has changed in 14 files since the last deploy tag.
   - Fix: Deploy once more, then record assess a house, build a team plan and ask the chat, with the time showing.
5. **O3: Keep the prompts in one file** (Should, effort M)
   - Problem: The prompts are spread over `app.py`, `v2.py` and `sop.py`.
   - Fix: Move them to one file, for example `backend/lambda/prompts.py`, and import them from there.

Also needed to pass: none

## Safe
| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| S1 | Must | Met | CloudFront `redirect-to-https`, template.yaml:84 | - | same |
| S2 | Must | Met | ChatGuardrail with PROMPT_ATTACK (template.yaml:161-170); app.py:303 | Live check at 14.30 | improved |
| S3 | Must | Met | Empty refused (app.py:179-185); 40,000 and 4,000 character limits | Live check at 14.30 | improved |
| S4 | Must | Met | No AKIA/ASIA keys in history; `.env*` ignored (.gitignore:4) | - | same |
| S5 | Should | Met | Scoped rights only, no `*` actions; explained in docs/permissions.md | - | improved |
| S6 | Should | Met | "made by AI and may be wrong" (en.ts:66, ms.ts:68) | - | improved |
| S7 | Should | Partial | `aws sso login` (README:76) is temporary; no removal date | Add removal date to README | same |

## Stable
| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| T1 | Must | Met | app.py:22 read_timeout 22 s, 1 attempt; friendly 429/502 messages | - | same |
| T2 | Must | Met | CrewUsagePlan 5 rps, burst 10, 600/day (template.yaml:372) | - | same |
| T3 | Must | Met | Tag `deploy-20261216-2256`; rollback steps README:90-97 | - | improved |
| T4 | Should | Unknown | No dated record after the final update | Record three uses with time | same |

## Cost-controlled
| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| C1 | Must | Unknown | No budget in template; account not checked | Create budget, screenshot it | same |
| C2 | Must | Met | maxTokens: app.py:300, v2.py:253, v2.py:267 | - | same |
| C3 | Must | Met | Template: serverless and on-demand only. Account not checked | Show billing page | same |
| C4 | Should | Met | docs/model-choice.md: models, choice, reason | - | same |
| C5 | Should | Met | Retention 7 days (template.yaml:281, 287, 362); AI text not logged | - | improved |

## Documented
| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| O1 | Must | Partial | Three alarms to AlertTopic (template.yaml:396-438); email unconfirmed | Confirm email, screenshot it | improved |
| O2 | Must | Met | README: purpose, diagram, redeploy steps (README:73-79) | - | improved |
| O3 | Should | Partial | Spec in `.kiro/specs/readiness-fixes/`; prompts in three files | Move prompts to one file | same |

## Unknown items: what to show us
- C1: a screenshot of the budget and its alert emails.
- O1: a screenshot of the SNS subscription with status "Confirmed".
- C3: the billing page, or `aws ec2 describe-instances`, showing nothing else running.
- T4: screenshots or a recording of three uses, with the time.
- All account checks need a valid SSO login (`aws sso login --profile sandbox`) by the team lead.

## Questions for the team
- S2: If the chat guardrail returns a setup error, `app.py:348-360` answers without it. Do you want that, or a refusal?
- T4: Is the live site on `main` (`dbf1344`) or on the tag? `web/` changed after the tag.
- O3: `.kiro/specs/readiness-fixes/tasks.md` still shows tasks 2-4 open, but PR #29 is merged. Can you tick them?

## History
| Date | Commit | Must Met | Should Met |
|---|---|---|---|
| 2026-12-17 10:04 | 89e3a56 | 10/12 | 4/7 |
| 2026-12-16 15:54 | 425cc8a | 6/12 | 1/7 |
| 2026-12-16 15:30 | a05a851 | 6/12 | 1/7 |
