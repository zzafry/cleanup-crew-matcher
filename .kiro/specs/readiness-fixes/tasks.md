# Tasks: readiness fixes

- [x] 1. Draft the code for S2, S3, O1 and T3 (branch `wip/wa-review-code-fixes`)
- [ ] 2. Update the 5 backend tests that send empty input; add tests for empty-input refusals and the chat guardrail request
- [ ] 3. Run `python3 -m unittest discover backend/tests` and `cfn-lint infra/template.yaml`
- [ ] 4. Open the pull request; name S2, S3, O1, T3 in it
- [ ] 5. Team lead: set `ALERT_EMAIL` in `.env.local`, deploy, click "Confirm subscription" in the SNS email
- [ ] 6. Team lead: create the USD 20 budget with alerts at 50% and 75% (C1)
- [ ] 7. Try in the live app: empty house, "ignore your instructions" in chat, a normal re-plan question
- [ ] 8. Re-run the Well-Architected review and update `docs/wa-review.md` History
