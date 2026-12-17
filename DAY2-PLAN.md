# Day 2 plan: Mission Day (17 Dec 2026)

**Our one improvement:** *Mission Day*. After the coordinator approves the teams, each team leader gets a private link.
They tap Arrived / Done / Need help, mark each volunteer In or Out, and report hazards with a photo. Amazon Bedrock
checks each hazard against our own safety SOP. The coordinator watches every house live on one board, gets a
head-count warning, and exports volunteer hours and roles (CSV).

Full spec: `.kiro/specs/mission-day/` (requirements, design, tasks). Read `requirements.md` first: the "One-page plan"
at the top is what the mentor checks.

**Why this one:** today the app stops at "briefings sent", and the clean-up day itself is invisible. This scores on
Clear Impact (volunteer safety), Built on AWS (Bedrock hazard check), Easy to Use (big buttons, no login for team
leaders), and Fresh Idea / Can Grow: Sahabat MADANI gets youth to the site; we deploy them safely. Say "could plug
into" in the pitch. Never "partner". Sahabat MADANI is run by ICU JPM, not MOHE.

## Timeline
| Time | Lead (with Claude Code) | Friend |
|---|---|---|
| now-11:15 | Commit this plan and spec; show `requirements.md` to a mentor | In Kiro: generate steering files `product.md`, `tech.md`, `structure.md` (see below) |
| 11:15-12:00 | Tasks 1-2: backend links and status | Check the liquid glass on signed-in screens locally (dashboard, operations, settings, login); note problems |
| 12:00-13:00 | Lunch | Lunch |
| 13:00-14:15 | Tasks 3-5: AI hazard check, team-leader page, board | Task 8: Bahasa Melayu text for new screens; start the Before/After card |
| 14:15 | Checklist already handed in (PR #34, 12/12 Must) | |
| 14:30-15:15 | Readiness review: don't deploy during it | Be at the table for the review |
| 15:15-15:45 | Tasks 6-7, merge, **deploy**, tag | Re-run `/wa-review` after the deploy (must stay 12/12 Must) |
| 15:45-16:15 | Fix what breaks. **Updates close 16:15** | Rehearse the 5 demo steps on two phones |
| 16:15-16:30 | No changes | **T4:** run three typical uses with the time showing; screenshot each |
| 16:30 | Lock | Lock |
| 16:50-18:00 | Rehearsal: Before/After card, 90-second backup video, pitch | Same |

If we are behind at 14:30, cut in this order: the 45-minute silence warning, then the CSV export, then the state and district fields.
The hazard check and the board are never cut: they are the demo.

## Friend: steering files in Kiro (about 10 minutes)
1. `git checkout main && git pull`, then `git checkout -b docs/kiro-steering`.
2. In Kiro: *Generate steering docs* (Kiro panel, Steering). It writes `.kiro/steering/product.md`, `tech.md` and
   `structure.md` from the code.
3. Check them: the product is for flood clean-up coordinators in Malaysia; the stack is Vue 3 + Python Lambda +
   Bedrock (Claude Haiku 4.5) in ap-southeast-5; every prompt lives in `backend/lambda/prompts.py`. Fix anything wrong.
4. Commit and open a PR. Do not touch `.kiro/steering/wa-review.md` or `read-review-first.md`.

## Demo script (5 steps, two phones)
1. Coordinator: open the approved demo operation and press **Start Mission Day**.
2. Team leader phone: open team B1's link, tap **Arrived**, mark 4 volunteers **In**.
3. Report hazard: *"water dripping into the kitchen switchboard"* + photo. The board turns red: *Stop work, licensed
   electrician, SOP 3.1*.
4. Tap **Done** after marking everyone **Out**. The card turns green.
5. Press **Export hours** and show the CSV (hours and roles, no phone or IC numbers).

## Rules for everyone
- Only the lead deploys or runs AWS commands. No live API in loops; about USD 7 is left before the sandbox freezes at USD 16.
- Every new prompt goes in `backend/lambda/prompts.py` (a test fails otherwise).
- Every new screen text goes in both `web/src/i18n/en.ts` and `ms.ts`.
- One branch and one PR per task; commit before each task; tests must pass:
  `python3 -m unittest discover backend/tests`, `node --test web/tests/*.test.ts`, `cd web && npm run build`.
- Never commit `.env.local`, keys, account IDs, real names or phone numbers.
