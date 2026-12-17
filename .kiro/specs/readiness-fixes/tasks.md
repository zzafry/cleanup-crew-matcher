# Tasks: readiness fixes

- [x] 1. Draft the code for S2, S3, O1 and T3 (branch `wip/wa-review-code-fixes`)
- [x] 2. Update the 5 backend tests that send empty input; add tests for empty-input refusals and the chat guardrail request
- [x] 3. Run `python3 -m unittest discover backend/tests` and `cfn-lint infra/template.yaml`
- [x] 4. Open the pull request; name S2, S3, O1, T3 in it (PR #29, merged)
- [x] 5. Team lead: set `ALERT_EMAIL` in `.env.local`, deploy, click "Confirm subscription" in the SNS email (deployed 2026-12-16 22:56; subscription confirmed)
- [x] 6. Team lead: create the budget with email alerts (C1: USD 15, alerts at 80% and 100%)
- [x] 7. Try in the live app: empty house, "ignore your instructions" in chat, a normal chat question (2026-12-17, all as expected)
- [x] 8. Re-run the Well-Architected review and update `docs/wa-review.md` History (2026-12-17 10:13: 12/12 Must)
- [x] 9. O3: move every prompt, unchanged, into `backend/lambda/prompts.py`; `backend/tests/test_prompts.py` checks the wording
- [ ] 10. T4: record three typical uses with the time showing, 16:15-16:30 on Day 2
- [ ] 11. Re-run the Well-Architected review for O3 and T4
