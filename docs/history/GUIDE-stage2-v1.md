# Cleanup Crew Matcher: Stage 2 Guide (PartyRock → AWS Bedrock)

**Team Z++, IIUM**, Top 2 in **GovTech & Social Impact**
Competition: AWS CendekiAwan 2026 (IIUM Generative AI Initiative)

Sources:
- Webinar slides (3 Dec 2026): `Bedrock_Webinar.pdf`, the source of the rules, deadline and judging criteria below
- All docs: https://docs.eliteacademy.id (Kiro Login, AWS Sandbox, Troubleshooting with Kiro guides)
- WhatsApp group (announcements, helpdesk, **upload link**): invite link is in the program email / webinar slides
- Tutorial: https://docs.eliteacademy.id/tutorials/partyrock-to-aws/tutorial.html
- Redeploy (sandbox): https://docs.eliteacademy.id/tutorials/partyrock-to-aws/redeploy-sandbox.html
- Competition: https://dcs.interactivelink.site/iium-aws-cendiakawan
- PartyRock app: https://partyrock.aws/u/imanzafri/8_6Tgd6bg/Cleanup-Crew-Matcher

---

## 1. Where we are

| Stage | Dates | What | Status |
|---|---|---|---|
| 1. Self-learning + PartyRock | until 27 Nov 2026 | PartyRock app + 3-min video pitch | ✅ Done: Top 2 GovTech & Social Impact at IIUM |
| **2. Build (Round 1)** | **3 Dec – Tue 8 Dec 2026, 12:00 noon MYT** | Turn PartyRock into a real web app on Amazon Bedrock (AWS Sandbox + Kiro access) | **In progress.** Competing against the Top 2 GovTech teams from every university |
| 3. Top 10 finalists | Announced **Fri 11 Dec** in WhatsApp | Top 10 get next steps directly (national hackathon & showcase) | Goal: Top 10 |

**Deliverables for Round 1 (deadline Tue 8 Dec, 12:00 noon MYT; late or incomplete entries may not be scored):**

| # | File | Spec |
|---|---|---|
| 1 | Pitch deck: `CA26_<Team>_<University>_Deck.pdf` | PDF, 16:9, ≤ 50 MB, covers all **8 criteria** (Section 7) |
| 2 | Demo video: `CA26_<Team>_<University>_Demo.mp4` | MP4, 1080p or 720p, ≤ 200 MB, **≤ 5 min**, recorded from the **running Bedrock app**, clear voice or captions |
| 3 | Form fields | Team name, university, category (GovTech & Social Impact), Team Lead |

Upload link is posted in the WhatsApp group. Team name "Z++" has `+` characters: ask in WhatsApp whether `CA26_Z++_IIUM_Deck.pdf` is OK, else use `CA26_ZPlusPlus_IIUM_Deck.pdf`.

**Update (organiser, `sources/references/NEW.md`): 5 items to prepare.**

| # | Item | Details |
|---|---|---|
| 1 | App screenshot | A screenshot of the app UI |
| 2 | **Live app link** | Public HTTPS link (our CloudFront URL). **Keep it running; do not delete the stack.** |
| 3 | Pitch deck | as above |
| 4 | Demo video | as above, recorded from the running app |
| 5 | **Social media post** | **Public** post showing the live site **next to the PartyRock prototype**, with `#AWSCendekiAwan2026 #GenAIwithAWS #AmazonBedrock #Elitery` |

Tips from the organiser: test the app link in a **private browser window** before submitting; set the post to **Public**; submit early (video uploads are slow). Top 10 nationwide go to the Hackathon & Grand Finale. The AI must run on Amazon Bedrock. Theme: **AI for Malaysia**.

---

## 2. Target architecture

```
User browser
   │  https://xxxx.cloudfront.net
   ▼
CloudFront (HTTPS) ──► private S3 bucket (frontend/index.html)
   │
   │  fetch() with x-api-key
   ▼
API Gateway (REST API, usage plan + quota)
   ▼
Lambda (Python, timeout ≤ 25 s)
   ▼
Amazon Bedrock: Claude Haiku 4.5 (global inference profile)

All infra = one SAM template (infra/template.yaml)
Region: ap-southeast-5 (Asia Pacific – Malaysia)
```

Rules from the tutorial:
- Use a **REST API** (`AWS::Serverless::Api`). Lambda Function URLs don't exist in ap-southeast-5.
- The S3 bucket stays **private**. Only CloudFront can read it (Origin Access Control). Use the S3 REST endpoint, **not** the `s3-website` endpoint.
- API Gateway cuts every request off at **29 s**, so keep the Lambda timeout at **25 s** or less.
- The API key is a usage-quota key, **not** authentication (it's visible in the page JS).

---

## 3. Widget → code mapping

Fill in the exact prompts from PartyRock (Edit → open each widget → copy the prompt, references and model).

| PartyRock widget | Type | Real app | Lambda task |
|---|---|---|---|
| How to use | Static text | HTML | — |
| Language | User input | `<select>` | — |
| House Photos (H1–H4) | Upload (images) | `<input type=file multiple>` → base64 | — |
| House Notes | User input | `<textarea>` | — |
| Volunteer Roster (CSV) | Upload (file) | `<input type=file>` → read as text | — |
| Crew Rules | User input | `<textarea>` | — |
| Job Cards | AI text (photos + notes) | output panel | `job_cards` |
| Safety Hand-offs | AI text (photos + notes) | output panel | `safety` |
| Crew Plan | AI text (roster + rules + job cards) | output panel | `crew_plan` |
| Crew Briefings | AI text (crew plan → WhatsApp text) | output panel + "Copy" button | `briefings` |
| Coordinator Assistant | Chatbot | chat box, history kept in the browser | `chat` |
| Disclaimer | Static text | HTML footer | — |

Design choice: **one Lambda** that routes on `{"task": "..."}`. That means fewer resources and only one IAM role.
The frontend runs the tasks **in order** (Job Cards → Safety → Crew Plan → Briefings), and each one feeds its output into the next. No single call should come near the 29 s limit.

Photo limit: Lambda accepts at most 6 MB per request, and base64 adds about 33%, so keep **all photos ≤ ~4 MB in total**. Resize them in the browser (canvas, max 1024 px, JPEG quality 0.8) before sending.

---

## 4. Which AWS path

Confirmed by the webinar: every team gets **Kiro + an AWS Sandbox** via an access email (sent by **Fri 4 Dec** to the registered email; check spam/promotions). No email by end of Fri 4 Dec → post in WhatsApp with name, university, registered email.
➡️ Use the **Sandbox path** (Section 5). In the sandbox, **skip tutorial Step 2** (account, MFA, OIDC role). The Personal-account path (Section 9) is only a fallback.

Sandbox facts:
- Portal: https://aws-sandbox.eliteacademy.id (Leases → Access Account). Login = **same email and password as Kiro**.
- SSO: https://eliteacademy.awsapps.com/start (sign-in region ap-southeast-1; deploy region **ap-southeast-5**)
- No credit card, no OIDC, no GitHub Actions. We deploy with `sam deploy` using the SSO sign-in.
- **Never create IAM users or access keys. Never put sandbox credentials in GitHub secrets.**
- Budget: **USD 20 credit, 30-day lease** (hitting it = Frozen; alerts at USD 10 and USD 14).
- **Update (NEW.md): almost every service is now open**: Lambda, API Gateway, Step Functions, EventBridge, SQS, DynamoDB, RDS (small/serverless), Cognito, S3, CloudFront, Amplify, ECS, Bedrock Agents/Knowledge Bases. Still blocked: Opus-class/GPT Sol/Astra models, very large EC2/RDS/SageMaker, reserved capacity. Allowed regions: ap-southeast-5, ap-southeast-1, ap-southeast-3, us-east-1, us-west-2. WhatsApp helpdesk: login and database are **not required**; Amplify in Singapore is allowed; third-party API keys are allowed.
- **More models (NEW.md):** (1) *CendekiAwan AI gateway*: Claude Haiku 5.5, Sonnet 5.5, Sonnet 5, GPT-6/5.6 Luna & Terra, Grok 4.7/4.6. Paid by the program (USD 1/day, USD 5/month per team, not the lease budget), called from the backend with the Lambda's own AWS role, no API key; answers **429** when the team or shared daily limit is hit, so keep Claude Haiku 4.5 as fallback. (2) *Open-weight models in us-west-2* (gpt-oss, Qwen3, Gemma 3, Mistral, DeepSeek, GLM, Kimi, MiniMax, Nemotron): use the lease budget. Gateway endpoint details: see the tutorial ("ready prompt").
- The tutorial's services table marks S3, CloudFront, API Gateway, Lambda, Bedrock, IAM, SAM and **Kiro** as "Required" (DynamoDB "chatbot apps only", WAF/Route 53 optional). No page mentions Next.js or other frameworks, and no page states the judging rules (those are only in the webinar slides).
- Lease states: Pending (wait for approval) → Active → Frozen (limit hit: access blocked, resources stay) → Expired (**account wiped**)
- Console session lasts 1 h. Credentials expire (`ExpiredTokenException` means log in again).
- Claude **Opus** models are blocked.

---

## 5. Step-by-step (sandbox path)

### Step 1: Capture the PartyRock app (10 min)
1. Open the PartyRock app → **Edit** (pencil, top right).
2. For each widget, note **Type, Title, Prompt, References, Model**.
3. Screenshot each widget's settings (Mac: `Cmd+Shift+4`).
4. Save them all in `partyrock/` in this folder.
- [ ] Every widget's prompt is captured.

### Step 2: Kiro + sandbox account (10 min)
0. Kiro (optional if building with Claude Code): download from kiro.dev/downloads → sign in with **Your organization → AWS IAM Identity Center**, start URL `https://eliteacademy.awsapps.com/start`, region `ap-southeast-1`, username = registered email → Allow. **Not** GitHub/Google/Builder ID (that's a personal account without the org plan).
1. Go to aws-sandbox.eliteacademy.id (same login as Kiro) → **Leases** → start/open a lease → **Access Account**.
2. Write down the **12-digit Account ID** (top right).
3. Switch the region to **Asia Pacific (Malaysia) ap-southeast-5**.
4. Note the **lease expiry date** and set a reminder 3 days before it.
- [x] Account ID: see the sandbox portal (kept out of this public repo)  Expiry: `3 Jan 2027, 2:48 PM`

### Step 3: Enable the Bedrock model (5–15 min)
1. Console → **Bedrock** → check the region is ap-southeast-5.
2. **Model catalog** → Anthropic → **Claude Haiku 4.5**.
3. If asked, submit **"use case details"** once (project name, one-line description, intended users). It can take up to 15 min.
   - Suggested text: *"Cleanup Crew Matcher: a student prototype that helps flood-relief coordinators match volunteers to house clean-up jobs. Users: NGO / district disaster coordinators."*
4. **Playgrounds → Chat** → Claude Haiku 4.5 → enter a flood-cleanup prompt → Run.
- [ ] The Playground answers.

Model IDs (always use the `global.` prefix):

| Model | ID |
|---|---|
| Claude Haiku 4.5 (default) | `global.anthropic.claude-haiku-4-5-20251001-v1:0` |
| Amazon Nova 2 Lite (fallback, no form) | `global.amazon.nova-2-lite-v1:0` |
| Claude Sonnet 4.5 (optional, stronger) | `global.anthropic.claude-sonnet-4-5-20250929-v1:0` |

> Without the `global.` prefix you get "on-demand throughput isn't supported".
> Image-generation models are **not** available in Malaysia. We don't need them.

### Step 4: Local tools (15 min, once)
Install on the laptop:
```bash
brew install awscli aws-sam-cli uv
```
Add a sandbox profile to `~/.aws/config` (back the file up first):
```ini
[profile sandbox]
sso_start_url = https://eliteacademy.awsapps.com/start
sso_region = ap-southeast-1
sso_account_id = <YOUR_12_DIGIT_ACCOUNT_ID>
sso_role_name = myisb_IsbUsersPS   # verify: the role name shown under the account at awsapps.com/start
region = ap-southeast-5
output = json
```
Log in and check:
```bash
aws sso login --profile sandbox
aws sts get-caller-identity --profile sandbox
```
Test the model from the CLI:
```bash
aws bedrock-runtime converse --profile sandbox --region ap-southeast-5 \
  --model-id global.anthropic.claude-haiku-4-5-20251001-v1:0 \
  --messages '[{"role":"user","content":[{"text":"Say hi in five words"}]}]' \
  --inference-config '{"maxTokens":20}'
```
- [ ] `get-caller-identity` shows the sandbox account
- [ ] The `converse` call returns text

### Step 5: Generate the code (Kiro or Claude) (30–60 min)
Project layout:
```
CleanUp Crew Matcher/
  frontend/index.html
  backend/lambda/app.py
  infra/template.yaml
  partyrock/            (screenshots and prompts)
  GUIDE.md
```
Use the tutorial's **App Planner** page plus the screenshots to build the prompt for Kiro. The generated code must have:
- **template.yaml:** `AWS::Serverless::Api` (REST, StageName `Prod`), CORS limited to the CloudFront origin, API key + **usage plan** (Throttle rate 5 / burst 10, Quota 1000/day), Lambda with `Timeout: 25`, private S3 bucket + CloudFront + OAC, Outputs: `FrontendUrl`, `ApiUrl`, `FrontendBucketName`, `DistributionId`.
- **Lambda IAM:** only `bedrock:InvokeModel` on the exact ARNs:
  ```
  arn:aws:bedrock:${AWS::Region}:${AWS::AccountId}:inference-profile/global.anthropic.claude-haiku-4-5-20251001-v1:0
  arn:aws:bedrock:${AWS::Region}::foundation-model/anthropic.claude-haiku-4-5-20251001-v1:0
  arn:aws:bedrock:::foundation-model/anthropic.claude-haiku-4-5-20251001-v1:0
  ```
  Never `foundation-model/*` or `inference-profile/global.*`.
- **app.py:** uses the Bedrock `converse` API, routes on `task`, sends images as `{"image": {"format": "jpeg", "source": {"bytes": ...}}}` blocks, and keeps the PartyRock prompts as the system prompts.
- **index.html:** placeholders `__API_URL__` and `__API_KEY__` (never real values in git). AI output is rendered with **marked.js + `DOMPurify.sanitize()`**, never raw `innerHTML`. Has a Run All button, a Copy button on the briefings, a chat box and the disclaimer.
- [ ] Nothing secret in the code (`grep -rnE "ASIA|AKIA|secret" .` finds nothing)

### Step 6: Deploy the backend (10–15 min; first deploy about 10 min because of CloudFront)
```bash
sam build --template infra/template.yaml
sam deploy \
  --stack-name cleanup-crew-matcher \
  --resolve-s3 \
  --capabilities CAPABILITY_IAM CAPABILITY_NAMED_IAM \
  --region ap-southeast-5 --profile sandbox \
  --parameter-overrides ApiKeyValue=<MAKE_UP_20_TO_128_LETTERS_AND_DIGITS> \
  --no-confirm-changeset --no-fail-on-empty-changeset
```
Read the outputs:
```bash
aws cloudformation describe-stacks --stack-name cleanup-crew-matcher \
  --region ap-southeast-5 --profile sandbox --query "Stacks[0].Outputs"
```
- [ ] Stack status `CREATE_COMPLETE`

### Step 7: Test the backend with curl
```bash
# should return AI text
curl -s -X POST "<ApiUrl>" -H "x-api-key: <KEY>" -H "Content-Type: application/json" \
  -d '{"task":"chat","messages":[{"role":"user","content":"Say hi in five words"}]}'

# should be refused (403)
curl -s -o /dev/null -w "%{http_code}\n" -X POST "<ApiUrl>" -d '{}'
```
- [ ] Authorised call returns text
- [ ] Call without a key returns 401/403

### Step 8: Upload the frontend (5 min)
1. Copy `frontend/index.html` to a **local, uncommitted** build copy and replace `__API_URL__` / `__API_KEY__` with the stack outputs.
2. Sync and invalidate:
```bash
aws s3 sync build/ s3://<FrontendBucketName>/ --cache-control no-cache \
  --region ap-southeast-5 --profile sandbox
aws cloudfront create-invalidation --distribution-id <DistributionId> \
  --paths "/*" --profile sandbox
```
- [ ] `FrontendUrl` opens over https

### Step 9: Full end-to-end test (20 min)
Use the Stage 1 demo data (Kg Contoh Baru, photos H1–H4, `volunteer_roster_B.csv`, the crew rules).
- [ ] Job Cards match the photos to the right houses
- [ ] Safety Hand-offs flag hazards (gas, electrical, standing water)
- [ ] Crew Plan catches: W06 under 18, W07 expired first-aid cert, W08 late, W09 licence expired, W13 Sat only, W16 age missing
- [ ] Briefings come out WhatsApp-ready
- [ ] Chat: "Jason says he can come at 10am. Can he lead a third crew?" → No (Rule 9)
- [ ] Each step finishes in < 25 s with all 4 photos
- [ ] CloudWatch `/aws/lambda/<function>` shows no errors

### Step 10: Safety and cost (10 min)
- [ ] **AWS Budget** of USD 5–10 with an email alert (Billing → Budgets → Monthly cost budget). The tutorial says this is required. It only alerts, it doesn't stop spending.
- [ ] CORS = CloudFront origin only
- [ ] Usage-plan quota is set
- [ ] Opening the S3 bucket URL directly shows **Access Denied**
- [ ] Optional: WAF rate limit (100 req / IP / 5 min). Costs about USD 6+/month, so **skip** it on a USD 20 lease unless asked.

### Step 11: Back up and document
1. Push the code to a **private GitHub repo** (no credentials, no filled-in `index.html`).
2. Write `REDEPLOY.md`: stack name, commands, model ID, key location.
3. If the lease expires: new lease → new Account ID → repeat Steps 2–8 (about 20–30 min).

### Step 12: Deck, video, submit (deadline Tue 8 Dec, 12:00 noon MYT)
- [ ] Deck: 8 slides mapped to the 8 criteria (Section 7), exported as 16:9 PDF ≤ 50 MB, named `CA26_<Team>_IIUM_Deck.pdf`
- [ ] Video recorded on the **live CloudFront URL** (not PartyRock), ≤ 5 min, 720p/1080p MP4 ≤ 200 MB, voice or captions, named `CA26_<Team>_IIUM_Demo.mp4`
  - Start with the problem (not the logo) → show the real app end to end → end with the impact number
- [ ] No API key, AWS account ID, credentials or real personal data on screen (blur the roster's phone numbers; don't show DevTools/Network with the `x-api-key`)
- [ ] Open both files on another device; play the video to the end
- [ ] Upload via the WhatsApp link with team name, university, category, Team Lead
- [ ] Submit the **live app link** (CloudFront URL) and an **app screenshot**; keep the stack running after submitting
- [ ] **Public social media post**: live site next to the PartyRock prototype + `#AWSCendekiAwan2026 #GenAIwithAWS #AmazonBedrock #Elitery`
- [ ] Open the live link in a private/incognito window on another device before submitting

---

## 6. Updating after go-live
Edit the code → `sam build && sam deploy ...` (Step 6) for backend changes. For frontend changes, redo Step 8 and hard-refresh the browser.
A failed deploy rolls back automatically (CloudFormation).

Delete everything (only when finished):
1. Empty the frontend bucket.
2. CloudFormation → stack → **Delete**.
3. Delete the SAM artifact bucket and the CloudWatch log groups.

---

## 7. Pitch: 8 judging criteria → 8 deck slides

Each criterion is scored 1–4. A 4 ("Excellent") needs **a number, a real story or a specific example**.

| Slide | Content | Criterion it proves |
|---|---|---|
| 1 | The problem and who has it (a real banjir story) | 1. Real Problem: real problem for real people? |
| 2 | What coordinators use today (WhatsApp + spreadsheets + memory), why AI (reads photos, checks rules, writes briefings) | 2. Fresh Idea: does it really need AI? |
| 3 | Architecture diagram, Bedrock model (Claude Haiku 4.5) and why (vision + fast + cheap, data in ap-southeast-5) | 3. Built on AWS, Bedrock at the core |
| 4 | Screenshots of the main flow (photos → job cards → crew plan → briefings) | 4. Easy to Use without help |
| 5 | Impact with a number (e.g. hours saved per village, unsafe assignments caught: estimate is fine) | 5. Clear Impact |
| 6 | First real user/organisation (a named NGO, JKM district office, APM unit or IIUM volunteer club) | 6. Usable in Real Life |
| 7 | How it grows + **cost per user** (Bedrock tokens per run × runs per flood) | 7. Can Grow |
| 8 | One-line takeaway | 8. Clear Pitch |

Pitch angle: GovTech & Social Impact. We're judged against other GovTech / social-impact apps, so we present Cleanup Crew Matcher as a **public-sector disaster-ops tool**, not only an NGO helper.

- **Users:** district disaster operations control centres, JKM, APM (Civil Defence) and NGO coordinators during floods (banjir).
- **Problem:** after a flood, coordinators match volunteers to houses by hand. That puts underage, uncertified or unavailable people into unsafe jobs and delays help to the elderly and families with babies.
- **What it does:** photos + notes + roster + rules → job cards, safety hand-offs, a rule-checked crew plan, WhatsApp briefings, and a what-if assistant.
- **Trust points:**
  - A human coordinator approves every crew. The AI only suggests.
  - Rules are enforced and explained (age, certificates, availability, transport).
  - Privacy: no faces, number plates or house numbers in photos. Photos are used only with residents' consent.
  - **Hosted in Malaysia:** the website, API, Lambda and logs run in AWS ap-southeast-5. The `global.` Bedrock inference profile may process AI requests in other AWS regions, so don't claim "data never leaves Malaysia".
  - A disclaimer and emergency guidance (999, district ops centre).
- **Built on AWS:** Amazon Bedrock (Claude), Lambda, API Gateway, S3, CloudFront, SAM. Serverless, pay-per-use, so the cost is near zero when idle.
- **Roadmap (3–6 months):** maps and locations → live volunteer check-in → Bahasa Melayu briefings → integration with NGO and agency systems (e.g. NADMA / district ops).

---

## 8. Schedule (Round 1 closes **Tue 8 Dec, 12:00 noon MYT**)

| Day | Tasks |
|---|---|
| Sat 5 Dec | Step 1 (capture PartyRock), Step 2 (lease), Step 3 (Bedrock form + Playground), Step 4 (tools), Step 5 (code) |
| Sun 6 Dec | Step 6–9 (deploy, curl test, frontend, full test), Step 10 (safety/cost), Step 11 (backup) |
| Mon 7 Dec | Fix prompts, build the deck, record + edit the video |
| Tue 8 Dec | Final checks on another device, **submit before 12:00 noon** (aim for 09:00) |

---

## 9. Fallback: personal AWS account path (only if there's no sandbox)
Needs a credit card. About 2 h.
1. Create an AWS account (Free support plan) → enable **MFA** on root → **Budget** USD 5–10.
2. IAM → Identity providers → OpenID Connect: `https://token.actions.githubusercontent.com`, audience `sts.amazonaws.com`.
3. IAM role `github-deployer` (web identity), trust `sub = repo:<GITHUB_USER>/<REPO>:ref:refs/heads/main`, least-privilege inline policy (no FullAccess). Save the ARN.
4. S3 deploy bucket in ap-southeast-5 (Block Public Access ON).
5. Bedrock: same as Step 3.
6. Private GitHub repo → upload `frontend/`, `backend/lambda/`, `infra/template.yaml`, `.github/workflows/deploy.yml`.
7. Repo Settings → Actions variables: `AWS_ROLE_ARN`, `SAM_DEPLOY_BUCKET`, `AWS_REGION=ap-southeast-5`. Secret: `API_KEY_VALUE`.
8. Actions → Run workflow → copy the Frontend URL from the "Print URLs" step.

---

## 10. Troubleshooting

| Error | Fix |
|---|---|
| `ExpiredTokenException` | `aws sso login --profile sandbox` |
| `on-demand throughput isn't supported` | Use the `global.` model ID |
| Model not found / use case not submitted | Step 3 form, or switch to Nova 2 Lite |
| `AccessDenied bedrock:InvokeModel` | Lambda policy must list the exact inference-profile + foundation-model ARNs |
| `AccessDenied iam:CreateRole` | Add `--capabilities CAPABILITY_NAMED_IAM` |
| `BucketAlreadyExists` | Add random characters, or use `--resolve-s3` |
| 403 from the API | Key mismatch or placeholder not replaced in `index.html` |
| 504 / timeout | The step took > 29 s: fewer or smaller photos, shorter output, split the task |
| Site shows the old version | CloudFront invalidation + hard refresh |
| `explicit deny in a service control policy` | Old lease expired. Start a new lease and redeploy |
| `ROLLBACK_COMPLETE` | Delete the stack (`aws cloudformation delete-stack ...`), then redeploy |
| CORS error in the browser console | Fix CORS in API Gateway **and** the Lambda response headers (origin = CloudFront URL) |
| Still stuck | Paste the **full** traceback + where it happened + what you wanted into Kiro/Claude; then WhatsApp helpdesk with team name, university, error text and screenshot |
| "No changes to deploy" | Fine, nothing to do |
