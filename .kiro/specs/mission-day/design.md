# Design: Mission Day

Builds on what exists. No new AWS service, no always-on resource (C3), no new IAM rights beyond the table and Bedrock
calls the API already has (S5).

## Data (DynamoDB single table `AppTable`)
| pk | sk | Fields | Notes |
|---|---|---|---|
| `FIELD#<token>` | `FIELD` | org_id, op_id, crew_id, expires | Token lookup for the public link. TTL on `expires`. |
| `ORG#<id>` | `LIVE#<op_id>#<crew_id>` | status, status_at, people `{volunteer_id: {in, out}}`, hazards `[...]`, updated, expires | One record per crew; the board queries prefix `LIVE#<op_id>#`. |

The crew snapshot the link shows (house, tasks, hazards, member names and roles, no phone or IC) is copied into the
`LIVE#` record when Mission Day starts, so the public page never reads the full operation.

## API
Signed-in (coordinator), new actions in `org.py` behind the Cognito JWT (`/org`):
- `mission_start {op_id}`: requires approved crews; writes one `FIELD#` and one `LIVE#` per crew; returns `{crew_id: token}`.
- `mission_board {op_id}`: returns all `LIVE#<op_id>#` records.
- State and district (Daerah): stored in the operation's `settings` (existing `save_item`), no new action.

Public (team leader), new tasks on `/invoke` (existing API key + usage plan: 5 rps, 600/day, T2):
- `field_get {token}`: returns the crew snapshot and its live record.
- `field_update {token, status? | person: {id, in|out}}`: validates the token and expiry, applies one change, stamps the time.
- `field_hazard {token, note, photo?}`: S3-style checks (note required, ≤ 500 chars; photo ≤ the existing image limit),
  PII mask via `pii.py`, then one Bedrock Converse call (Haiku 4.5, `HAZARD_TRIAGE` in `prompts.py`, forced tool
  schema, `maxTokens` 400, read timeout 22 s as T1), then the code floor: `HAZARD_WORDS` from `v2.py` force "stop work".

Errors reuse the existing friendly messages (429, 502, timeout). Unknown or expired token → 404 with the R1.3 text.

## AI: `HAZARD_TRIAGE` (prompts.py)
CRAFT prompt. Input: hazard note, optional photo, the organisation's SOP sections (prompt-cached as today via `SOP_CITE`).
Output tool schema: `severity` (stop_work | caution), `category` (electrical | gas | structural | chemical | biological |
other), `action` (≤ 25 words), `call` (who), `sop_section`, `sop_quote`. `sop.verify` drops a quote that is not in the SOP.
Never states that anything is safe. Add a wording test in `backend/tests/test_prompts.py`.

## Web (Vue)
- `pages/MissionPage.vue` at `/app/operations/:id/mission`: the coordinator board (cards, red-first sort, head-count
  banner, "Export hours" builds the CSV in the browser from `mission_board`). Polls every 8 s while visible.
- `pages/FieldPage.vue` at `/f/:token` (public, no sign-in): one column, BM first, 4 large buttons, member list with
  In/Out toggles, "Report hazard" sheet (note + camera photo) showing the AI result.
- Wizard step 4 (Approve & brief): a "Start Mission Day" button after approval; briefings include the crew's link.
- Text in `i18n/en.ts` and `ms.ts`. Glass surfaces from `style.css`; status colour always with an icon and a word.

## Safety rules in code (not only the prompt)
Stop-work floor (keyword list), Done refused while anyone is In, no phone/IC in links or CSV, never "safe".

## Tests
Backend: token expiry, crew isolation (a token never returns another crew), Done-while-In refused, the hazard floor
overrides the model, empty and long notes refused, CSV has no phone/IC. Bedrock faked as in the existing tests.
Frontend: CSV builder and hours rounding (`node --test`).
