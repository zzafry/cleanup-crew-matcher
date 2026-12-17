# Tasks: Mission Day

Commit after every task. After each merge, re-run the three typical uses locally (assess a house, team plan, chat).
Owner: **Lead** = team lead (with Claude Code), **Friend** = teammate.

- [x] 1. Lead · Backend data + coordinator actions: `mission_start`, `mission_board` in `org.py`; `FIELD#` / `LIVE#`
      records with TTL. Tests: token expiry, crew isolation. (R1, R4)
- [x] 2. Lead · Public field tasks on `/invoke`: `field_get`, `field_update` with Done-while-In refused. Tests. (R1, R2)
- [x] 3. Lead · AI hazard check: `HAZARD_TRIAGE` in `prompts.py`, `field_hazard` with PII mask, `maxTokens`, timeout,
      code floor, `sop.verify`. Tests with Bedrock faked; one live call only, by the lead (still to do after deploy). (R3)
- [x] 4. Lead · `FieldPage.vue` (`/f/:token`): buttons, In/Out list, hazard sheet, expired-link message. (R1.3, R2, R3)
- [x] 5. Lead · `MissionPage.vue`: board, red-first sort, head-count banner, 45-min silence, polling. (R4)
- [x] 6. Lead · "Start Mission Day" in step 4; link added to each briefing; state and district (Daerah) fields on the operation. (R1, R5.3)
- [x] 7. Lead · Export hours CSV + `node --test` for the CSV builder and hours rounding. (R5)
- [x] 8. Friend · Bahasa Melayu text for every new string in `ms.ts`; check both languages on a 360 px phone.
- [ ] 9. Lead · Merge, deploy (`scripts/deploy.sh`), tag. Then Friend re-runs `/wa-review`: still 12/12 Must.
- [ ] 10. Friend · Rehearse the 5 demo steps on two phones; T4: record three typical uses with the time (16:15-16:30).
