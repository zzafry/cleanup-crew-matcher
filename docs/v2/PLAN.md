# Cleanup Crew Matcher v2: plan

Branch: `feature/v2`. The current v1 site (`frontend/index.html`) stays live and untouched until v2 is tested and you say "switch".

**How to change this plan:** every feature is a module with an ID (M0–M12) and an on/off switch (`web/src/config/features.ts` for the page, `FEATURES` env var for the backend). Say "drop M7", "move M10 after M4", or "change M5: no sign-up link" and only that module changes.

Decisions already made (6 Dec 2026): Vue 3; design "Warm glass" in light + dark; open organisation sign-up plus a no-login demo; demo photos = AI-generated set + credited real flood photos; up to **10 houses** per operation; coordinator is the main user.

---

## 1. Rules check (applies to every module)

| Rule (source) | How v2 meets it |
|---|---|
| AI runs on Amazon Bedrock (webinar) | Every AI call goes to Bedrock: Claude Haiku 4.5 in our account, Sonnet 5.5 through the program's Bedrock gateway. No non-Bedrock AI. |
| Gateway called from the backend, never the browser (NEW.md) | Only the Lambda calls it, signed with its own role (SigV4, `execute-api`). |
| Allowed services and regions (NEW.md) | Cognito, DynamoDB, S3, Lambda, API Gateway, CloudFront in **ap-southeast-5**. Nothing blocked (no Opus, no big EC2/RDS/SageMaker). |
| USD 20 lease budget (sandbox) | Pay-per-use only; no always-on servers, no OpenSearch. Estimate in section 5. |
| No IAM users or keys; no sandbox credentials in GitHub (sandbox guide) | Deploy with SSO from the laptop, as today. CI runs tests only, with no AWS access. |
| Live link stays public and running (NEW.md) | v1 stays live while v2 is built at a preview path; switch only after full testing. |
| No keys or personal data in repo, deck or video (webinar) | Unchanged: `.env.local`, `build/`, `web/dist/` git-ignored; demo rosters are fictional. |
| Kiro "Required" in the tutorial | Use Kiro for a real task (for example a Spec for M4) and show it in the deck. Ask the helpdesk about the other AI coding tool. |
| PDPA 2010 (Malaysian law, once real rosters are stored) | Consent notice, data in ap-southeast-5, delete-my-org button, photos expire after 30 days (M4). |

## 2. Architecture

```
Browser (Vue app, S3 + CloudFront)
  ├─ Demo mode (no login) ──x-api-key──► API Gateway /demo/*  ──► Lambda "api"
  └─ Signed in (Cognito) ──JWT────────► API Gateway /org/*   ──► Lambda "api"
                                                                  │
         Lambda "api" ── starts jobs ──► Lambda "worker" (async, up to 5 min)
                │                              │
                ├─ DynamoDB (orgs, rosters, rules, operations, jobs, audit log)
                ├─ S3 private (house photos, SOP PDFs; presigned upload, 30-day expiry)
                └─ Bedrock: Haiku 4.5 (photos)  +  gateway Sonnet 5.5 → fallback Haiku 4.5 (crew plan)
```

Why a background "worker" Lambda: with 10 houses the crew plan can take longer than API Gateway's 29 s limit. The page starts a job, then checks its status every 2 s. This is simpler than Step Functions and enough for 10 houses.

## 3. Modules

Effort: S = under half a day, M = about a day, L = 2+ days. "Judging" lists the criteria it mainly helps (1 Real problem … 8 Clear pitch).

| ID | Module | What it does | AWS / tech | Judging | Effort | Switch |
|---|---|---|---|---|---|---|
| **M0** | Foundation + "Warm glass" design | Vue 3 + Vite + TypeScript + Tailwind; router, i18n (EN/BM), state; design system (light + dark, dotted-grid canvas, frosted cards, safety-orange accent); landing page; app shell with sidebar; deploy to a preview path | S3, CloudFront | 4, 8 | M | always on |
| **M1** | Demo mode | "Try the demo" with no login; one click loads a demo set: AI-generated B1–B4 (interiors) or real flood photos (credited, CC BY-SA); nothing saved | API key route (today's) | 4, 6 | S | `demo` |
| **M2** | Planning wizard (10 houses) | Steps: houses → assess → crew plan → approve → brief → ask. Each house assessed in parallel; crew plan as a background job with live progress | Lambda worker, DynamoDB jobs | 4, 7 | M | always on |
| **M3** | AI accuracy pack | (a) **Hard rules**: structured fields (clean-up date, minimum age, max crew size, required roles) checked by code, not the AI; free-text rules still go to the AI. (b) Code guards: no volunteer in two crews, no oversized crew, no ineligible member in a ready crew. (c) Sonnet 5.5 via gateway for the crew plan, fallback Haiku 4.5 on 429/error. (d) Prompt fixes (van for bulky waste). (e) Automatic accuracy test on T1–T4 → a number for the deck | Bedrock, gateway | 2, 3, 5 | M | `sonnetPlan`, `hardRules` |
| **M4** | Accounts + workspaces | Open sign-up creates an organisation (you = admin); invite coordinators; saved rosters, rules, SOPs; operation history; **audit log** (who approved which crew, when); delete-org-data; photos auto-delete after 30 days | Cognito, DynamoDB, S3 | 6, 7 | L | `accounts` |
| **M5** | Roster intake | Coordinator uploads CSV, Excel, PDF or **a photo of a paper list** → AI turns it into an editable table. Optional **volunteer sign-up link/QR** (no account): entries land in "Pending" until the coordinator approves | Bedrock (vision/document), DynamoDB | 6 | M | `rosterImport`, `signupLink` |
| **M6** | SOP-grounded safety | NGO uploads its safety SOP PDF once; safety hand-offs and chat cite it ("SOP §4.2"). Sent directly to Claude as a document, no vector database | Bedrock document input, S3 | 2, 3, 6 | S | `sop` |
| **M7** | PII guardrail | Masks phone and IC numbers before the AI sees rosters or notes | Bedrock Guardrails (region to verify) | 6 | S | `guardrail` |
| **M8** | Better inputs | Phone camera capture, iPhone HEIC photos; *optional* Bahasa Melayu voice notes for house notes | browser; Amazon Transcribe (region to verify) | 4 | S / M | `camera`, `voice` |
| **M9** | Coordinator tools | Re-plan with an instruction ("W02 can't come") with every rule re-checked; export/print the crew plan as PDF; demo-mode autosave in the browser | Bedrock | 4, 6 | M | `replan`, `export` |
| **M10** | Works on poor connections | Installable app (PWA): opens offline with the last loaded operation | browser | 6 | S | `pwa` |
| **M11** | Briefing image (optional) | Brings back PartyRock's briefing-card illustration | Amazon Nova Canvas (us-east-1) | 8 | S | `briefingImage` |
| **M12** | Submission kit | App screenshot; side-by-side image (PartyRock vs live) + post caption with the 4 hashtags; deck outline + speaker notes for the 8 criteria; video script ≤ 5 min; private-window check | n/a | all | M | n/a |
| — | Engineering extras | GitHub Actions running unit tests (no AWS access); architecture diagram for the deck | GitHub | 3 | S | n/a |

**Suggested order:** M0 → M1 → M2 → M3 → M12 (first full submission-ready version) → M4 → M5 → M6 → M9 → M7 → M8 → M10 → M11.
**Suggested cut line if time runs short:** everything up to M3 + M12 is a complete, stronger entry; M4 onward adds depth.

## 4. Data model (M4, DynamoDB single table)

| PK | SK | Holds |
|---|---|---|
| `ORG#<id>` | `META` | name, created, admin |
| `ORG#<id>` | `USER#<sub>` | role (admin/coordinator) |
| `ORG#<id>` | `ROSTER#<id>` | volunteers (fictional in demo) |
| `ORG#<id>` | `RULES#<id>` | hard rules + free text |
| `ORG#<id>` | `SOP#<id>` | S3 key, title |
| `ORG#<id>` | `OP#<id>` | operation: houses, results, status |
| `ORG#<id>` | `AUDIT#<time>` | who did what (approve crew, delete data) |
| `JOB#<id>` | `JOB` | background job status + result (expires after 1 day) |
| `SIGNUP#<token>` | `ENTRY#<id>` | volunteer sign-ups pending approval |

Isolation rule: the Lambda takes the organisation ID **only from the Cognito token**, never from the request. Tests check that one organisation cannot read another's data.

## 5. Cost estimate (to verify with the Kiro cost prompt)

| Item | Estimate |
|---|---|
| A 10-house run, photos on Haiku 4.5 | about USD 0.10–0.20 from the lease |
| Crew plan on Sonnet 5.5 via gateway | from the program's USD 1/day, not the lease |
| Cognito, DynamoDB, S3, Lambda, API Gateway, CloudFront at our usage | cents per month |
| Avoided on purpose | OpenSearch / Knowledge Base vector store, NAT gateways, always-on servers, WAF |

## 6. To verify before building the module

- Gateway models actually open for our sandbox (one tutorial page still says "not open yet") → M3c.
- Bedrock Guardrails in ap-southeast-5 → M7.
- Amazon Transcribe Malay in ap-southeast-5 or ap-southeast-1 → M8 voice.
- Each Commons photo checked by eye for faces, number plates and house numbers; credits recorded in `data/photos-real/CREDITS.md` → M1.

## 7. Status

| Module | Status | Notes |
|---|---|---|
| M0 | ✅ built | Landing page, warm-glass design (light + dark), EN/BM, app shell |
| M1 | ✅ built | Two demo sets: AI-generated village (B1–B4) and 3 real flood photos (credited, `web/public/demo/real/CREDITS.md`) |
| M2 | ✅ built | 5-step wizard, up to 10 houses assessed in parallel (5 at a time), crew plan as a background job (worker Lambda + DynamoDB) |
| M3a/b | ✅ built | Hard rules form; code checks every volunteer (age, exact age, availability, certificate dates) and every crew (eligible, roles, one crew each, size, required roles, structural); duplicates flagged |
| M3c | ⏸ built, switched off | The program gateway caps answers at 2048 tokens including Sonnet 5.5's hidden reasoning, which a crew plan exceeds. Turn on with `PLAN_MODEL=sonnet-5.5 scripts/deploy.sh` if the cap is raised. |
| M3d | ✅ built | Weekday given to the AI; hazards only with a concrete sign; electrical hazards and bulky waste are hand-off gaps, not blocks (crew rules 3 and 8) |
| M3e | ✅ built | `python3 backend/eval/run_eval.py --runs 3` against the live API: **74/75 checks passed (98%)** on 6 Dec 2026 |
| M4 | ✅ built | Cognito sign-in (open sign-up, confirmed instantly by a pre sign-up trigger, no emailed code); organisation with admin/coordinator roles; invite by email + one-time 8-character code (14 days) the admin shares; saved rosters, rule sets and operations (autosave after each step, reopen with photos from private S3); audit log (status changes, approvals, withdrawals, invites); delete-everything (DynamoDB + S3); photos expire after 30 days. Organisation is resolved only from the verified token. Browser-tested with 3 accounts: 13/13 checks incl. isolation between organisations. Demo stays login-free. |
| M5 | ✅ built | Roster as an editable table (still CSV text for the AI). Import CSV, Excel, PDF, Word or a photo of a printed/handwritten list: Claude Haiku 4.5 copies it into named fields (document/image block, no judging); plain row numbers become W-numbers; hard-to-read rows highlighted. Live: paper photo 5–7 s, xlsx/pdf/docx 2–5 s, columns correct in 3/3 runs. Volunteer sign-up link + QR (no account, honeypot, 200 pending max, 30-day expiry); coordinator approves into a saved roster or rejects; phone numbers stay with the sign-up and never enter the roster the AI reads; audit-logged. Demo has a sample paper list (`web/public/demo/paper_list.jpg`, a fictional illustration). Browser-tested: 12/12 sign-up checks, demo import → plan (16-year-old from the photo held back). The volunteer sign-up link/QR was removed on 8 Dec 2026 (coordinators import their own roster). |
| M6 | ✅ built | Safety SOP (PDF, Word or photo) copied once into numbered sections by a background job (sample PDF: 13 sections in 10 s) and saved per organisation; the coordinator checks the copy before saving. Sent whole with each house assessment and chat (no vector DB) behind a Bedrock prompt-cache point (tested: second call reads 14k tokens from cache). Hazards carry `sop_section` + `sop_quote`; code keeps a citation only if the quote is in the SOP (live demo: 12/12 hazards cited, 12/12 kept). Chat cites sections (e.g. under-18 question → SOP §2.2). Demo: "Use sample SOP" (`web/public/demo/sop_sample.json`/`.pdf`, fictional). Eval after the change: 73/75 over 3 runs (the misses were one house in one run). |
| M9 | ✅ built | Re-plan with one instruction (`plan_start` + `replan: {instruction, previous}`): reuses the plan's volunteer checks (no second roster read, ~3 s live), the AI edits only the affected crews, people the instruction takes out are held back by code, and every crew is re-checked by `engine.guard_plan`. Changed crews are marked; approvals stay only on unchanged crews. Live: "W02 Grace cannot come" → W02 in no crew; "put W06 (17) in B1" → refused by the AI and still blocked by code. Print / Save as PDF via the browser (`PrintPlan.vue`, print-only CSS; demo plan = 2 A4 pages; no phone numbers, as M5 never stores them). Demo autosave in `localStorage` (this browser only) with Start over. No undo. |
| M7 | ✅ built | Bedrock Guardrails (available in ap-southeast-5) `PiiGuardrail`: built-in PHONE + EMAIL and custom regexes for MyKad IC and Malaysian phone numbers, ANONYMIZE on input only (`InputEnabled` must be set explicitly, or nothing is checked). `pii.py` calls ApplyGuardrail once per request on the coordinator's free text (roster, notes, rules, chat, re-plan instruction) before any AI call; if the guardrail fails, the same patterns are masked locally. Page shows one notice once anything was hidden. Live: owner phone, Grace's phone/IC/email masked; Grace still counted as first aider; chat asked for her number answers with the placeholders only. Photos and imported files are not masked (the import prompt already says never to copy phone or IC numbers). |
| M8 | ✅ built (no voice) | **Take photo** button on phones (`capture="environment"`, shown only on touch screens; camera photos become H1, H2, ...). iPhone HEIC photos for houses, the paper-list import and the SOP: the browser decodes them if it can (Safari), otherwise `heic-to` (LGPL-3.0, pinned 1.6.7) is loaded on demand as a separate 790 KB (gzip) chunk; `.heic` files with no MIME type (Windows) are accepted. Fixed the step-1 roster/rules boxes widening the page on phones; every demo step checked at 390 px. Voice notes (Amazon Transcribe) skipped by the user's choice to save budget. |
| M10 | ✅ built | PWA via `vite-plugin-pwa` 1.3.0 (Workbox): manifest + icons (`web/public/icons`, drawn from the logo), installable, service worker precaches the app and demo files (45 files, 3.5 MB; the HEIC decoder is fetched only when needed), Google Fonts cached at runtime. Offline: the demo reopens from its browser copy (M9); signed in, the account and the last opened operation are kept on the device (`lib/offline.ts`, text always, photos if they fit) and wiped on sign-out; the dashboard links to it, the operation shows "Offline copy from …" and is not auto-saved. A banner says AI features need a connection. Live (Chrome offline mode): 11/11. Only one operation is kept offline. |
| Design | ✅ built | "Glassy" pass (user's reference video): blurred warm room photo behind frosted panels (`web/src/assets/bg.jpg`, 13 KB, from our own AI image H1), coral gradient accent (white text ≥ 4.5:1), crimson + icon for danger, pill buttons, hover lift, count-up tiles (`StatTile`), progress ring (`Ring`), italic serif accent words (Instrument Serif). Landing: two-column hero with an example plan card, 97% (73/75) stat, new features section. Dashboard: greeting, latest-operation card, upcoming clean-ups week strip, 4 tiles (from a per-operation `summary` saved by org.py). Sidebar: sections, active pill, sign-up badge, collapsible. Crew plan: coral summary card with ring. |
| Polish | ✅ built | Motion: one ease-out curve, page/step transitions, staggered card entrance, ring sweep, press feedback, smooth scroll, loading shimmer, re-plan glow; all off with reduced motion. Fixes after the pre-M12 review: public quota 600 requests/day (key is visible in the page; the account's existing $10 budget alarm covers the rest), Malaysian Malay instead of Indonesian, Real flood photos demo reaches approve and brief (R1/R2 ready, R3 handed off), crew names shown once (`lib/crew.ts`), BM hazard labels in the printout, unused feature switches removed. |
| M7–M12 | planned | |

Changes from the plan made while building: electrical hazard = hand-off gap (the NGO rule only forbids volunteers touching wiring; blocking every crew left one electrician for every house).
