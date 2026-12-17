# Contributing

Welcome to the team. This page gets you from zero to your first change. Read [`README.md`](README.md) first for what the app does.

> **Before you write any code, read [`docs/wa-review.md`](docs/wa-review.md).** It is our Well-Architected review for the Day 2 readiness check: what passes, what is still open, and the top fixes. If your change touches an open item, say which ID (for example S3 or O1) in your pull request. When you fix one, ask for the review to be re-run.

## 1. Set up (once)

You need [Git](https://git-scm.com), [Node.js 22.18 or newer](https://nodejs.org) (the tests run TypeScript directly) and, for backend tests, Python 3 with `pip`.

```bash
git clone https://github.com/zzafry/cleanup-crew-matcher.git
cd cleanup-crew-matcher/web
npm install
npm run dev          # open http://localhost:5173
```

The pages, the demo village and all layouts work right away. The AI buttons (Assess, Build team plan, chat) and sign-in need step 2.

## 2. Get the private settings

Two small files connect your computer to the live API. They are **not in Git** and must never be committed.

1. Ask the team lead for the values (in a private chat, not in the repo or a public group).
2. Copy the templates and fill them in:

```bash
cp .env.example .env.local            # from the repo root: the API key
cp web/.env.example web/.env.local    # the API address and the Cognito sign-in IDs
```

3. Restart `npm run dev`. The AI buttons now work through a local proxy.

**The AI costs real money from the team's AWS budget** (about 1–2 US cents per full demo run; the account has a USD 20 limit). Browse and change layouts freely, but only press Assess / Build team plan when you need to test them. Do not run `backend/eval/run_eval.py` unless the team lead asks.

You do **not** get AWS access. Only the team lead deploys (`scripts/deploy.sh`), because the sandbox account is personal and its credentials must never be shared or put in GitHub.

## 3. Make a change

```bash
git checkout main && git pull                 # start from the latest version
git checkout -b feature/short-description     # one branch per change
# ...edit, then check it in the browser...
node --test web/tests/*.test.ts               # frontend tests
cd web && npm run build && cd ..              # must pass (type check)
git add -A && git commit -m "Say what changed and why"
git push -u origin feature/short-description
```

Then open a **Pull Request** on GitHub (it offers a button after the push). Describe what you changed and how you checked it; add a screenshot for visual changes. The team lead reviews, merges and deploys.

Keep each pull request to one topic. Never push straight to `main`.

## 4. Where to change what

| I want to change… | File |
|---|---|
| Any text on screen | `web/src/i18n/en.ts` **and** `web/src/i18n/ms.ts` (same key in both) |
| The landing page | `web/src/pages/LandingPage.vue` |
| A demo step (1 Inputs … 5 Ask) | `web/src/components/wizard/Step*.vue` |
| House cards / team cards | `web/src/components/wizard/HouseResult.vue`, `CrewCard.vue` |
| The WhatsApp briefing layout | `web/src/lib/briefing.ts` (+ `wa` texts in the i18n files) |
| Colours, glass, buttons, motion | `web/src/style.css` |
| Phone menu / signed-in menu | `web/src/components/NavDrawer.vue`, `ShellNav.vue`, `AppShell.vue` |
| Demo houses, roster, rules, SOP | `web/public/demo/` and `web/src/lib/demo.ts` |
| What the AI is asked to do (prompts) | `backend/lambda/prompts.py` (every prompt, in one file; test: `backend/tests/test_prompts.py`) |
| A hard rule checked by code | `backend/lambda/engine.py` (+ a test in `backend/tests/test_engine.py`) |
| AWS resources | `infra/template.yaml` (talk to the team lead first) |

The plan and status of every module is in [`docs/v2/PLAN.md`](docs/v2/PLAN.md).

## 5. Rules

- **Never commit secrets or personal data:** no `.env.local` files, API keys, passwords, AWS account IDs, real volunteers' names or phone numbers, or photos with faces, number plates or house numbers. `git status` before every commit.
- **Both languages:** every new screen text goes in `en.ts` and `ms.ts`. Malay means Malaysian Malay (*rosak*, *keadaan*), not Indonesian.
- **Safety wording stays safe:** the app never says a house is safe, and electrical, gas and structural work always goes to qualified people.
- **Phones first:** check every visual change at phone width (browser dev tools → device toolbar, e.g. 390 px wide) and on a computer. No sideways scrolling.
- **Tests pass** before you open a pull request; add a small test when you add logic.
- Changing prompts or rules can change results: say so in the pull request so the team lead can rerun the accuracy test.
  When you change a prompt on purpose, update its fingerprint in `backend/tests/test_prompts.py`.

## 6. Useful commands

```bash
cd web && npm run dev                                  # local app
node --test web/tests/*.test.ts                        # frontend tests
python3 -m unittest discover backend/tests             # backend tests (first: pip install boto3 -r backend/lambda/requirements.txt)
cd web && npm run build                                # type check + production build
```

Stuck? Ask in the team chat with the exact error text and what you were trying to do.
