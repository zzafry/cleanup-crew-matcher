# Well-Architected review: Team Z++ (IIUM), Cleanup Crew Matcher

Date: 2026-12-16 15:54 · Commit: 425cc8a (only docs changed since a05a851) · Account: not checked (no AWS CLI, no AWS profile or credentials on this computer) · Region: ap-southeast-5 (from `infra/template.yaml`)

Reviewed by Claude Code from the repository only (second pass 15:54: every cited line re-checked). This computer has no AWS CLI, no `~/.aws/config` and no credentials, so no account commands were run. Items that need the account are marked Unknown. Code paths below are in `backend/lambda/` unless stated.

> **Status:** the fixes below are open. Anyone may pick one up later: name its ID in your pull request.
> C1 (budget) and O1 (alarm email) need the team lead in the AWS console.

## Summary
- Must items: 6 of 12 Met · Passes: Not yet
- Should items: 1 of 7 Met
- Since the last review: no status changed. Evidence corrected for S4, T1, T2 and C3.
- Live checks for 14.30: S1, S2, S3 (mentors try the app); T4 is run by the team

## Top 5 fixes
1. **C1: Show an AWS Budget** (Must, effort S)
   - Problem: The template has no budget, and nobody could check the account.
   - Fix: The team lead creates a USD 20 budget with email alerts at 50% and 75%, and takes a screenshot.
2. **O1: Add an error alarm with email** (Must, effort S)
   - Problem: There is no CloudWatch alarm or SNS topic in the template.
   - Fix: Add an alarm on Lambda `Errors` for CrewFunction and WorkerFunction to an SNS email topic. Then confirm the subscription email.
3. **S2: Turn on safety filters in the guardrail** (Must, effort M)
   - Problem: The guardrail only hides personal numbers. It has no content filters and no prompt-attack filter.
   - Fix: Add `ContentPolicyConfig` with `PROMPT_ATTACK` to `PiiGuardrail`, and pass `guardrailConfig` on the chat model call.
4. **S3: Refuse empty input** (Must, effort S)
   - Problem: Empty text fields become "(empty)" and still go to the model. Only chat refuses empty input.
   - Fix: In `text_field` (`backend/lambda/app.py:166`; line 170 returns `(empty)`), raise `BadRequest` for required fields that are empty, with a clear message.
5. **T3: Name the last working version** (Must, effort S)
   - Problem: There is no Git tag and no rollback steps.
   - Fix: Tag the deployed commit (for example `v1-day2`), and add one sentence on rollback to the README: check out the tag, run `scripts/deploy.sh`.

Also needed to pass: O2 (add short redeploy steps to the README)

## Safe
| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| S1 | Must | Met | CloudFront `redirect-to-https`, template.yaml:76; FrontendUrl https | - | unchanged |
| S2 | Must | Partial | PiiGuardrail: PII only, applied with ApplyGuardrail (pii.py:29) | Add prompt-attack and content filters; attach to chat | first |
| S3 | Must | Partial | Length limits: app.py:168, chat 4000; empty text not refused | Refuse empty required fields | first |
| S4 | Must | Met | No AKIA key in tracked files or history; `.env*` ignored (.gitignore:4), only `.env.example` is tracked. By design the API key is built into the web JS (deploy.sh), capped by the usage plan (T2). template.yaml:229 holds the account ID and API ID (not secrets) | - | unchanged |
| S5 | Should | Partial | Bedrock limited to Haiku 4.5 ARNs; extra DynamoDB/S3 rights | Explain the extra scoped rights, or trim them | first |
| S6 | Should | Partial | Disclaimer in i18n/en.ts:55 does not say "AI may be wrong" | Add "AI suggestions may be wrong" | first |
| S7 | Should | Partial | deploy.sh uses `aws sso login` (temporary); no removal date | Add removal date to README | first |

## Stable
| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| T1 | Must | Met | app.py:21: read_timeout 22 s, 1 attempt. v2.py:37 (`_bedrock_slow`): read_timeout 150 s, 2 attempts, inside WorkerFunction Timeout 300 (template.yaml:209). Friendly 429/502 messages | - | unchanged |
| T2 | Must | Met | CrewUsagePlan: 5 rps, burst 10, 600/day (template.yaml:341-354) | - | first |
| T3 | Must | Partial | SAM deploy from code; no Git tag, no rollback steps | Tag release; add rollback line | first |
| T4 | Should | Unknown | Team runs it in the 16.15 buffer | Record three uses with time | first |

## Cost-controlled
| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| C1 | Must | Unknown | No budget in template; account not checked | Create budget, screenshot it | first |
| C2 | Must | Met | maxTokens: app.py:280, v2.py:253, v2.py:267 | - | first |
| C3 | Must | Met | Template only: Lambda, on-demand DynamoDB, S3, CloudFront, Cognito, Bedrock Guardrail. Account not checked | Confirm account has nothing else running | first |
| C4 | Should | Met | docs/model-choice.md: models, choice, reason | - | first |
| C5 | Should | Partial | Log retention 14 days; app.py:355 logs raw AI output | Set 7 days; stop logging AI output | first |

## Documented
| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| O1 | Must | Unknown | No alarm or SNS in template; account not checked | Add alarm + email, confirm it | first |
| O2 | Must | Partial | README: purpose and diagram; redeploy only named | Add 3-line redeploy steps | first |
| O3 | Should | Partial | Small PRs; prompts in app.py, v2.py, sop.py; no .kiro/specs | Move prompts to one file; add spec | first |

## Unknown items: what to show us
- C1: a screenshot of the budget and its alert emails.
- O1: a screenshot of the alarm and a "Confirmed" SNS subscription.
- C3: the billing page or `aws ec2 describe-instances`, showing nothing else is running.
- T4: screenshots or a recording of three uses, with the time.
- S7: `aws iam list-users` showing no long-lived access keys.

## Questions for the team
- Can the team lead run the account checks (`aws sts get-caller-identity`, budgets, alarms) to settle C1, O1 and C3?

## History
| Date | Commit | Must Met | Should Met |
|---|---|---|---|
| 2026-12-16 15:30 | a05a851 | 6/12 | 1/7 |
| 2026-12-16 15:54 | 425cc8a | 6/12 | 1/7 |
