# TODO: Cleanup Crew Matcher → Amazon Bedrock (Round 1)

Deadline: **Tue 8 Dec 2026, 12:00 noon MYT**. Details for every step are in `GUIDE.md` (Section 5).
`[YOU]` = needs your browser/login/hands. `[CLAUDE]` = ask Claude Code to do it.

## A. Setup (blocks everything else)
- [ ] [YOU] Join the WhatsApp group; confirm the Kiro/Sandbox access email arrived (GUIDE §4)
- [x] [YOU] Capture every PartyRock widget (type, title, prompt, references, model) → `docs/partyrock-prompts.md` + `docs/partyrock-widgets/` (GUIDE Step 1)
- [x] [YOU] Demo data: `data/` (photos B1–B4, roster B, house notes, crew rules)
- [x] [YOU] Crew rules 1–10: `data/crew-rules/crew-rules_Sunday-15-Nov_roster-B.txt`
- [x] [YOU] Sandbox lease Active → Account ID in the portal, expires 3 Jan 2027 (Step 2)
- [x] [YOU] Bedrock in ap-southeast-5 (no form needed: Haiku 4.5 already answers): Claude Haiku 4.5 use-case form + Playground test (Step 3)
- [x] [CLAUDE] awscli 2.43.2 + SAM 1.174.1 installed; `[profile sandbox]` written to `~/.aws/config`
- [x] [YOU] `aws sso login --profile sandbox` (opens the browser) (Step 4)
- [x] [CLAUDE] Verify: `get-caller-identity` + `bedrock-runtime converse` return OK

## B. Build
- [x] [CLAUDE] `git init`, `.gitignore` (`build/`, `.aws-sam/`, `samconfig.toml`, `sources/`, `*.mp4`)
- [x] [CLAUDE] `infra/template.yaml` (REST API + key + usage plan, Lambda 25 s, least-privilege Bedrock IAM, private S3 + CloudFront OAC, outputs)
- [x] [CLAUDE] `backend/lambda/app.py` (+ `backend/tests/test_app.py`, 6 tests pass) (one Lambda, routes on `task`: job_cards, safety, crew_plan, briefings, chat; PartyRock prompts as system prompts)
- [x] [CLAUDE] `frontend/index.html` (inputs, client-side photo resize, Run All chain, marked + DOMPurify, Copy, chat, disclaimer)
- [x] [CLAUDE] `scripts/deploy.sh` (sam build/deploy → fill placeholders into `build/` → s3 sync → invalidate)

## B2. Website improvements (done, deployed)
- [x] [CLAUDE] Structured AI output (forced tool use) + volunteer checks first + code guard: a crew with an unassignable volunteer is never 'ready'
- [x] [CLAUDE] Redesign: step-by-step flow, EN/BM labels, house cards with priority + hazard chips, summary numbers, approval tick-boxes, WhatsApp send buttons, branding
- [ ] [YOU] Review the live site on laptop + phone; list design/wording changes
- [ ] [CLAUDE] Prompt tuning: B1 marked ready without a van for bulky waste (rule 8); W17 sometimes proposed for two houses

## C. Deploy & test
- [x] [CLAUDE] API key generated in `.env.local` (git-ignored)
- [x] [CLAUDE] Deploy, curl tests (200 with key, 403 without) (Steps 6–8) (live URL: ask the team lead; not in this public repo)
- [ ] [YOU+CLAUDE] End-to-end test with demo data; tune prompts until all checks in Step 9 pass
- [ ] [YOU] AWS Budget USD 5–10 with email alert (Step 10)
- [x] [CLAUDE] Security checks: S3 direct = Access Denied, CORS = CloudFront only, no secrets in repo
- [ ] [CLAUDE] `REDEPLOY.md`; merge into github.com/zzafry/cleanup-crew-matcher (PUBLIC repo: never commit .env.local / build/) after [YOU] confirm the push

## D. Submit
- [ ] [CLAUDE] Deck outline + speaker script mapped to the 8 criteria (GUIDE §7); architecture diagram
- [ ] [YOU] Impact number + first real user/org (name a real NGO / JKM / APM contact if possible)
- [ ] [YOU] Build deck → `CA26_<Team>_IIUM_Deck.pdf` (16:9, ≤ 50 MB)
- [ ] [CLAUDE] Video script ≤ 5 min (problem → live app → impact number)
- [ ] [YOU] Record on the live CloudFront URL → `CA26_<Team>_IIUM_Demo.mp4` (≤ 200 MB, 720p/1080p, voice/captions, no keys/PII on screen)
- [ ] [YOU] App screenshot (clean, no key/DevTools) + live app link; keep the stack running after submitting
- [ ] [CLAUDE] Side-by-side image (PartyRock prototype | live Bedrock app) + post caption with the 4 hashtags; [YOU] post it **Public**
- [ ] [YOU] Open the live link in a private window; check both files on another device; upload before **Tue 8 Dec 12:00**
