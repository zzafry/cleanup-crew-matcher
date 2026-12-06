# CleanUp Crew Matcher

**AWS CendekiAwan 2026 IIUM Generative AI Challenge · GovTech & Social Impact · Stage 1: AWS PartyRock · Stage 2: web app on Amazon Bedrock**

After a flood, an NGO coordinator has damaged houses, a list of volunteers and their own safety rules. CleanUp Crew Matcher turns **house photos + house notes + a volunteer roster + the NGO's crew rules** into job cards, safety hand-offs, a rule-checked crew plan and ready-to-send briefings. A coordinator approves every crew.

- **Stage 1 app (PartyRock):** https://partyrock.aws/u/imanzafri/8_6Tgd6bg/Cleanup-Crew-Matcher
- **Demo video (3 min):** https://youtu.be/cUt2TyvvkEo
- **Screenshots:** [`screenshots/`](screenshots/)

## What's in this repo

```
screenshots/    5 app screenshots (submission)
data/
  photos/       B1–B4 (main demo), H1–H3 (gas/appliance test)
  rosters/      volunteer_roster_A.csv, volunteer_roster_B.csv (made-up test data)
  house-notes/  text to paste into the House Notes box
  crew-rules/   text to paste into the Crew Rules box (Sunday / Saturday)
tests/          step-by-step test checklists + results log
docs/           system analysis, video plan + script, Stage 2 research,
                PartyRock prompts (partyrock-prompts.md) + widget screenshots
frontend/       Stage 2 web page (index.html; __API_URL__/__API_KEY__ filled at deploy)
backend/        Stage 2 Lambda (lambda/app.py) + unit tests
infra/          Stage 2 AWS SAM template (template.yaml)
scripts/        deploy.sh (one-command deploy to the AWS sandbox)
GUIDE.md        Stage 2 rules, setup steps, pitch plan, troubleshooting
TODO.md         Stage 2 task list
```

## How the app works

| Widget | Type | What it does |
|---|---|---|
| House Photos | input | 1–4 photos, one per house |
| House Notes | input | one line per house: place, distance, residents, work needed |
| Volunteer Roster | input | CSV / PDF / Word list of volunteers |
| Crew Rules | input | the NGO's own rules, in plain words |
| Job Cards | AI | per house: what the photo shows, tasks, tools, crew size, priority |
| Safety Hand-Offs | AI | hazards, why they matter, who to hand off to |
| Crew Plan | AI | checks every volunteer against every rule, builds crews, lists gaps |
| Crew Briefing Card | AI image | illustration for the briefing |
| Crew Briefings | AI | short message per crew, ready to copy and send |
| Coordinator Assistant | AI chat | what-if questions ("Jason can come at 10am?") |

## Try it in 2 minutes

1. Open the app link and click **Remix** (or use it directly).
2. Upload `data/photos/B1.jpg` to `B4.jpg` into **House Photos**.
3. Paste `data/house-notes/house-notes_B1-B4.txt` into **House Notes**.
4. Upload `data/rosters/volunteer_roster_B.csv` into **Volunteer Roster**.
5. Paste `data/crew-rules/crew-rules_Sunday-15-Nov_roster-B.txt` into **Crew Rules**.
6. Press **Play**, then check the output against [`tests/T1-roster-B-sunday.md`](tests/T1-roster-B-sunday.md).

More tests (second roster, gas cylinders, chat questions) are in [`tests/`](tests/README.md).

## Known limitations

- The AI can build different crews on different runs with the same inputs. Always check against the rules.
- It did not flag the possible duplicate volunteer (W04 Nadia / W10 Nadia R.).
- It says it can't read photo file names; it matches photos to houses by what's in them.
- The generated briefing image can show a child, which conflicts with the 18+ rule.
- It can't judge structural or electrical safety from a photo. A team leader checks on site.

## Stage 2: web app on Amazon Bedrock (built)

The PartyRock app rebuilt as a real serverless web app in AWS Asia Pacific (Malaysia), following the program's PartyRock-to-AWS tutorial:

```
Browser ──HTTPS──► CloudFront ──► private S3 (frontend/index.html)
   └──HTTPS + x-api-key──► API Gateway (REST, usage plan) ──► Lambda (Python) ──► Amazon Bedrock (Claude Haiku 4.5)
```

- **Flow:** inputs → job cards + safety hand-offs (photos read in parallel) → rule-checked crew plan → coordinator approves crews → WhatsApp briefings → what-if chat. English / Bahasa Melayu.
- **Structured AI output:** every step except chat uses forced tool use, so the page renders cards, badges and tick-boxes from JSON.
- **Safety:** the crew plan checks every volunteer against the rules first; a code guard never marks a crew ready if it includes someone the plan marked unassignable. The coordinator approves every crew.
- **No database:** nothing is stored server-side (privacy by design).

**Deploy** (team lead only; needs the AWS sandbox SSO login, never put AWS credentials in this repo):

```bash
aws sso login --profile sandbox
echo "API_KEY_VALUE=<20-128 letters/digits>" > .env.local   # git-ignored
scripts/deploy.sh                                             # build, deploy, upload page, clear cache
```

**Team workflow:** edit → push → team lead pulls and runs `scripts/deploy.sh`. Preview the design by opening `frontend/index.html` locally (AI buttons only work on the live site).
**Tests:** `python3 -m unittest discover backend/tests` (needs boto3; Bedrock is faked) and `node --test web/tests/*.test.ts`. Full steps: [`GUIDE.md`](GUIDE.md).

### v2 (in progress, branch `feature/v2`)

Vue 3 app in [`web/`](web/), plan and module switches in [`docs/v2/PLAN.md`](docs/v2/PLAN.md). Signed-in organisations (M4) use Amazon Cognito; the demo needs no account. Rosters (M5) import from CSV, Excel, PDF, Word or a photo of a paper list, and volunteers can sign up through a link the coordinator approves. Hazard hand-offs and the chat cite the organisation's safety SOP (M6); a citation is shown only if its quote is really in the SOP. Coordinators can re-plan with one sentence ("W02 can't come"), with every rule re-checked by code, and print the crew plan or save it as PDF (M9). Phone, IC and email numbers in anything the coordinator types are hidden by Amazon Bedrock Guardrails before the AI sees it (M7). On a phone, coordinators can take house photos with the camera, and iPhone HEIC photos work in every browser (M8; HEIC decoding by [heic-to](https://github.com/hoppergee/heic-to), LGPL-3.0, loaded only when needed). The app can be installed on a phone and opens with no signal, showing the last opened crew plan (M10). `scripts/deploy.sh` deploys v2 to the site root (also kept at `/v2/index.html` for links made during the preview); v1 (`frontend/`) is no longer deployed.

```bash
cd web && npm install && npm run dev                  # local preview at http://localhost:5173, real AI via a proxy
python3 backend/eval/run_eval.py --runs 3             # accuracy test (T1-T3) against the live API, a few US cents
```

Earlier Stage 2 research (Amplify/Cognito/DynamoDB idea, superseded: the sandbox restricts DynamoDB): [`docs/stage2/stage2-research-notes.md`](docs/stage2/stage2-research-notes.md).

## Data and privacy

All volunteer names in the rosters are made-up test data. Use real photos only with residents' consent, and with no faces, number plates or house numbers.
