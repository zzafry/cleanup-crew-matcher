---
inclusion: always
---

# Project structure

```
backend/lambda/     Python Lambda code (one package, several entry points)
backend/tests/      unittest suites, no AWS
backend/eval/       live accuracy test (team lead only; costs money)
web/                Vue 3 app
infra/template.yaml every AWS resource (SAM)
scripts/deploy.sh   build + deploy (team lead only)
data/               demo and test inputs: photos, rosters, house notes, crew rules
docs/               wa-review.md (readiness review), v2/PLAN.md (modules M0-M12), model-choice.md, permissions.md
.kiro/specs/        Kiro specs: mission-day, readiness-fixes
```

## Backend modules

| File | Role |
|---|---|
| `app.py` | Entry point `handler`: validates input, routes on `body["task"]`. Runs v1 tasks (`job_cards`, `safety`, `crew_plan`, `briefings`, `chat`) via `TASKS` + `SCHEMAS`. Holds shared helpers (`obj`, `arr`, `enum`, `S`, `B`, `BadRequest`, `text_field`, `bedrock` client). `worker` hands off to `v2.worker`. |
| `v2.py` | Current app tasks (`V2_TASKS`): `assess_house`, `plan_start` + `job_status` (background job), `roster_import`, `sop_start`. `bedrock_form` (forced-tool Converse call), `gateway_json` (Sonnet gateway), `hazard_floor`. |
| `prompts.py` | **Every AI prompt** (O3). Imported by name into `app.py`, `v2.py`, `sop.py`, `org.py`. |
| `engine.py` | Hard rules checked by code: volunteer checks, certificate dates, `guard_plan`. No AI judgement. |
| `org.py` | Signed-in routes on `/org` (`run`): organisation, members, invites, saved items, audit log, photos, Mission Day board. Public team-leader tasks `FIELD_TASKS` (`field_get`, `field_update`, `field_hazard`). |
| `sop.py` | SOP schema, `as_text`, and `verify` (keeps a citation only if its quote is in the SOP). |
| `summary.py` | Counts crews, places and seats in code for the chat, with an allow-list of plan fields. |
| `pii.py` | Masks phone, IC and email before any AI call (guardrail, then local regex fallback). |
| `presignup.py` | Cognito pre sign-up trigger. |

Organisation IDs come **only** from the verified Cognito token, never from the request body.

## Frontend (`web/src/`)

| Path | What is in it |
|---|---|
| `pages/` | Route pages: `LandingPage`, `WizardPage` (demo and operations), `DashboardPage`, `OperationsPage`, `SavedPage`, `SopPage`, `SettingsPage`, `LoginPage`, `MissionPage`, `FieldPage` (`/f/:token`) |
| `components/wizard/` | Wizard steps `StepInputs`, `StepAssess`, `StepPlan`, `StepBrief`, `StepAsk`, plus `HouseResult`, `CrewCard`, `GapsPanel`, `PrintPlan` |
| `components/` | Shared UI: `AppShell`, `ShellNav`, `NavDrawer`, `GlassCard`, `Chip`, `Icon`, `RosterEditor`, toggles |
| `sections/` | Landing page sections |
| `lib/` | Logic without UI: `api.ts`, `auth.ts`, `briefing.ts`, `crew.ts`, `csv.ts`, `mission.ts`, `offline.ts`, `demo.ts`, `types.ts`, ... |
| `stores/` | Pinia stores: `account.ts`, `operation.ts` |
| `i18n/en.ts`, `i18n/ms.ts` | **All screen text**, same keys in both files |
| `config/features.ts` | Module switches (`demo`, `accounts`, `rosterImport`, `sop`) |
| `router.ts` | Routes; `meta.feature` gates a route, `/app/*` needs sign-in |
| `style.css` | Design tokens, glass panels, buttons, motion |

Demo assets live in `web/public/demo/` and are wired up in `web/src/lib/demo.ts`.

## Where to put a change

- **New or changed AI prompt:** `backend/lambda/prompts.py` only. A deliberate wording change also needs its SHA-256
  fingerprint updated in `backend/tests/test_prompts.py`, and a note in the PR so the team lead can rerun the accuracy test.
  Known gap: `IMPORT_PROMPT` is still in `v2.py` (an f-string the test misses). This is the open O3 item in `docs/wa-review.md`.
- **New hard rule:** `engine.py` + a test in `backend/tests/test_engine.py`.
- **New backend task:** handler in `v2.py` (add it to `V2_TASKS`) or `org.py`; schema built with `obj`/`arr`/`enum`;
  explicit `maxTokens`; friendly `BadRequest` messages; empty input refused (S3).
- **New screen text:** a key in both `en.ts` and `ms.ts`.
- **New pure logic in the web app:** `web/src/lib/` + a `web/tests/<name>.test.ts`.
- **AWS resources:** `infra/template.yaml`, only after talking to the team lead. Keep scoped IAM policies (no `*`
  actions, S5), 7-day log retention (C5) and the usage plan (T2).

## Naming

- Feature modules are M0-M12 (`docs/v2/PLAN.md`); readiness items are S/T/C/O IDs (`docs/wa-review.md`).
  Name the relevant ID in code comments and pull requests.
- Branches: `feature/...`, `fix/...`, `docs/...`, one topic per pull request; never push to `main`.
- Volunteer IDs in data are `W01`, `W02`, ...; house IDs are short codes such as `H1`, `B1`, `R1`.
