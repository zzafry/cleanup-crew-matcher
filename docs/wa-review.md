# Well-Architected review: Team Z++ (IIUM), Cleanup Crew Matcher

Date: 2026-12-17 12:42 · Commit: 3045506 (tag `deploy-20261217-1204`) · Account: ID ending 0028 (full ID left out, see AGENTS.md rules) · Region: ap-southeast-5

Reviewed by Kiro from the repository and the AWS account (profile `sandbox`, temporary SSO role). Stack `cleanup-crew-matcher` is UPDATE_COMPLETE, last updated 12:03 MYT; the web app was uploaded 12:04 MYT. So the live app is commit 3045506. Only read commands were run. Code paths are in `backend/lambda/` unless stated.

Update 17 Dec (after this review): Mission Day was removed from the app, including `org.py:field_hazard` and its prompt; the items below about it no longer apply.

New since 10:13: Mission Day (team-leader links, hazard check with Bedrock in `org.py:field_hazard`) and all prompts moved to `prompts.py`. The new hazard check keeps every Must item: it has `maxTokens` 400, the 22-second time limit, a friendly fallback, and empty and over-500-character notes are refused.

## Summary
- Must items: 12 of 12 Met · Passes: Yes
- Should items: 5 of 7 Met
- Since the last review: 0 improved, 0 got worse (O3 is close: one prompt left)
- Spend so far: USD 8.83 of the USD 15 budget (59%); the 80% email comes at USD 12
- Live checks for 14.30: S1, S2, S3 (mentors try the app); T4 is run by the team

## Top 5 fixes
Only two items are open, both Should. A third fix makes S2 stronger.
1. **T4: Record three typical uses** (Should, effort S)
   - Problem: There is no dated record yet, and another deploy is planned at 15:15.
   - Fix: After the last deploy, record assess a house, build a team plan and ask the chat, with the time showing.
2. **O3: Move the last prompt into prompts.py** (Should, effort S)
   - Problem: `IMPORT_PROMPT` is still in `v2.py:102`. The test misses it because it is an f-string.
   - Fix: Move it to `prompts.py`, and make `test_prompts.py:68` also check f-strings (`ast.JoinedStr`).
3. **S2: Check hazard notes with the chat guardrail** (Must, already Met; effort M)
   - Problem: The hazard note goes to the model with only the PII guardrail, not the prompt-attack filter.
   - Fix: Wrap the note in `guardContent` and pass `guardrailConfig`, as the chat does in `app.py:229-240`.

Also needed to pass: none

## Safe
| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| S1 | Must | Met | CloudFront `redirect-to-https` (account and template.yaml:84) | Live check at 14.30 | same |
| S2 | Must | Met | Chat guardrail READY with PROMPT_ATTACK HIGH; app.py:240 | Add to hazard check (fix 3) | same |
| S3 | Must | Met | Empty refused (app.py, org.py field_hazard); 500-character note limit | Live check at 14.30 | same |
| S4 | Must | Met | No AKIA/ASIA keys in history; `.env*` ignored (.gitignore:4) | - | same |
| S5 | Should | Met | Roles unchanged: scoped inline policies, no `*` actions | - | same |
| S6 | Should | Met | Notice on all pages; field page adds "AI suggestions may be wrong" | - | same |
| S7 | Should | Met | Temporary sandbox SSO role; `aws iam list-users` returns no users | - | same |

## Stable
| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| T1 | Must | Met | 22 s limit, 1 attempt; hazard fallback "AI is busy", report saved | - | same |
| T2 | Must | Met | Usage plan 5 rps, burst 10, 600/day; field tasks use it | - | same |
| T3 | Must | Met | Tag `deploy-20261217-1204` is the live deploy; rollback README:88-94 | - | same |
| T4 | Should | Unknown | No dated record after the final update | Record three uses with time | same |

## Cost-controlled
| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| C1 | Must | Met | Budget USD 15, no filters, email at 80%, 100%; spend USD 8.83 | - | same |
| C2 | Must | Met | maxTokens on every call, including hazard check (org.py:493, 400) | - | same |
| C3 | Must | Met | No EC2 instances or NAT gateways in ap-southeast-5 | - | same |
| C4 | Should | Met | docs/model-choice.md: models, choice, reason | - | same |
| C5 | Should | Met | 3 log groups at 7 days; hazard notes not logged | - | same |

## Documented
| ID | Level | Status | Evidence | Fix | Since last |
|---|---|---|---|---|---|
| O1 | Must | Met | 3 alarms (state OK) to `cleanup-crew-matcher-alerts`; email confirmed | - | same |
| O2 | Must | Met | README: purpose, diagram, redeploy steps (README:71-77) | - | same |
| O3 | Should | Partial | prompts.py, spec `.kiro/specs/mission-day/`; IMPORT_PROMPT in v2.py | Move IMPORT_PROMPT (fix 2) | same |

## Unknown items: what to show us
- T4: screenshots or a recording of three uses, with the time.
- C3: the sandbox role cannot list provisioned throughput (`bedrock:ListProvisionedModelThroughputs` denied). Nothing else always-on was found.

## Questions for the team
- S2: If the chat guardrail returns a setup error, `app.py:290-301` answers without it. Do you want that, or a refusal?
- S2: Should hazard notes also go through the chat guardrail, or is the code safety floor (`hazard_floor_hit`) enough?
- C1: USD 8.83 is spent. Who watches for the 80% email (USD 12) during the demo tests?

## History
| Date | Commit | Must Met | Should Met |
|---|---|---|---|
| 2026-12-17 12:42 | 3045506 | 12/12 | 5/7 |
| 2026-12-17 10:13 | 223d805 | 12/12 | 5/7 |
| 2026-12-17 10:04 | 89e3a56 | 10/12 | 4/7 |
| 2026-12-16 15:54 | 425cc8a | 6/12 | 1/7 |
| 2026-12-16 15:30 | a05a851 | 6/12 | 1/7 |
