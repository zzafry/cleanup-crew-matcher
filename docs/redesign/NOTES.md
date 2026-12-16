# Cleanup Crew Matcher — Redesign Notes

> **Entry point:** [`index.html`](index.html) + [`app.js`](app.js), modularly split into `styles/`, `data/`, `components/`, `sections/`, and `assets/` (works both over `http://localhost:8080` and directly via `file://`).

### Folder Structure

```text
docs/redesign/
├── index.html                        # Minimal 47-line shell linking modular CSS, components & sections
├── app.js                            # Application bootstrapper, routing, scroll reveals & tabular count-up
├── assets/                           # Real flood photos (R1, R2, R3), B3 demo photo, poster & 720p MP4
├── styles/
│   ├── tokens.css                    # Light & Dark palette tokens, typography, reset & core buttons
│   ├── components.css                # Splash, topbar, Carbon status glyphs, USWDS alerts, GOV.UK warnings, dossiers, crew sheets & WhatsApp pane
│   ├── sections.css                  # Full-viewport hero loop, proof strip, demo walkthrough, editorial bands & workspace shell
│   └── motion.css                    # Corporate motion system, reading progress hairline, reduced-motion & print rules
├── data/
│   ├── state.js                      # Shared reactive state, asset map & formatting helpers
│   ├── copy-en.js                    # English (EN) copy & operational dataset
│   └── copy-ms.js                    # Malaysian Bahasa Melayu (BM) copy & operational dataset
├── components/
│   ├── status-indicator.js           # IBM Carbon geometric status indicators & USWDS disclaimer alert
│   ├── splash-screen.js              # Animated Logo.vue opening splashscreen
│   ├── topbar.js                     # Unified sticky header, underline tabs, EN/BM switch, Sun/Moon icon toggle & scroll hairline
│   ├── side-nav.js                   # Workspace left navigation rail
│   ├── step-trail.js                 # 5-step operation trail bar
│   ├── job-dossier.js                # Photo-first horizontal house job card + GOV.UK warning + verbatim SOP citation
│   ├── crew-sheet.js                 # Team approval card + human avatars + code-lock alert
│   └── whatsapp-preview.js           # Sticky live WhatsApp briefing phone preview
└── sections/
    ├── landing-hero.js               # Full-screen looping background photo hero + staggered text entrance
    ├── landing-demo.js               # Proof metrics strip + dedicated 27-second playable demo section
    ├── landing-overview.js           # 4-house photo strip, problem split, 5-step workflow, 7 features, Trust & AWS + footer
    ├── dashboard-section.js          # Coordinator dashboard (task list, upcoming schedule, org totals, operations table)
    ├── jobs-section.js               # Job cards workspace screen
    └── approval-section.js           # Team approval + live WhatsApp briefings + 1-sentence re-plan + volunteer rulings
```

---

## 1. The Design Idea: Calm Civic Utility (Replacing "Warm Glass")

The existing app ("Warm Glass" in `web/src/style.css`) puts frosted panels (`backdrop-filter: blur(22px)`) over a fixed blurred room photograph with clay/terracotta surfaces, coral gradients, and `Instrument Serif` display italics. As NN/G's guidance on glassmorphism highlights, translucent panels over photographs lose legibility outdoors on a phone screen.

This redesign replaces that look completely with a **flat, document-like civic interface**:

- **No card soup, no pill soup, no eyebrows or AI hype:** Clean warm-white paper (`#FAF7F5` / `#FFFFFF` light) and deep espresso-charcoal (`#14100E` / `#1D1715` dark) hold the workspace with crisp `1px` rules and whitespace. Zero uppercase eyebrow kickers, zero model-name/AI-indicator badges, zero glowing ambient orbs, and zero decorative `01/02/03` template numerals.
- **Restrained colour:** Roughly 90% of the workspace is calm dark ink on clean warm-white paper. **Coral (`#C23E2B` light / `#F0705A` dark)** — matching the existing app's brand accent and the demo video's `banjir` highlight — is the single brand accent for primary actions and active navigation underlines. Semantic colours appear **only** on Carbon geometric status indicators, GOV.UK hazard warnings, and USWDS alerts, with Danger kept a deeper distinct crimson (`#9F1239`).
- **Built for outdoor phone use:** Crisp `Instrument Sans` headings paired with `Source Sans 3` body typography (clean open counters, distinct `1/I/l`, tabular numerals without slashed zeros), `≥ 44px` touch targets, flat non-overlapping photo captions, and explicit timestamps (`MYT`).
- **Core rule stays unmistakable:** Every hard rule is checked by code, and a coordinator approves every team. Blocked teams cannot be approved (explicit USWDS error alert explaining why), and WhatsApp briefings are generated live only for approved teams.

---

## 2. Colours (WCAG 2.2 AA+)

| Role | Light (`data-theme="light"`) | Dark (`data-theme="dark"`) | Usage |
|---|---|---|---|
| Page canvas | `#FAF7F5` / `#FFFFFF` | `#14100E` / `#1D1715` | Clean matte warm-white paper & deep espresso-charcoal dark surface (zero glass blur) |
| Subtle surface | `#F2ECE9` | `#28201D` | Inset SOP quotes, avatars, WhatsApp framing |
| Hairline / strong divider | `#E2D9D4` / `#786C66` | `#3A2F2A` / `#7A6961` | Task list rows, Check Answers dividers, button borders |
| Primary / secondary / muted ink | `#1C1614` / `#463B36` / `#665851` | `#F6F0ED` / `#D4C8C1` / `#A99B92` | Body copy, headings, metadata (≥ 6.5:1 AA on paper) |
| Brand accent (Coral) | `#C23E2B` (`#FFFFFF` text, 5.18:1 AA) | `#F0705A` (`#1B0B08` text, 7.1:1 AAA) | Primary buttons, active tab/sidebar bars, links (`#952E25` light / `#FF9580` dark) |
| Ready (`ok`) | `#0F5F2D` / `#ECFDF3` | `#86EFAC` / `#0F2E1D` | Carbon circle-check glyph, checked approval control |
| Handed off (`handoff`) | `#B45309` / `#FFF7E6` | `#FCD34D` / `#33240A` | Carbon triangle-`!` glyph, electrical/PPE warning icon |
| Warning (`warn`) | `#8A5306` / `#FEFBE8` | `#FCD34D` / `#2E2109` | Carbon diamond glyph, USWDS warning alerts (disclaimer, duplicates) |
| Not ready / blocked (`bad`) | `#9F1239` / `#FFF1F2` | `#FDA4AF` / `#3B1220` | Carbon square-`×` glyph, structural DO NOT ENTER icon, USWDS error alert |
| Keyboard focus | `3px solid #952E25` | `3px solid #FF9580` | Unmistakable `:focus-visible` ring on every interactive control |

---

## 3. Fonts

- **Headings & UI display:** `Instrument Sans` (weights 500–700) — a crisp modern neo-grotesque with tight editorial rhythm and zero decorative quirk, avoiding overused SaaS/AI template fonts (`Plus Jakarta Sans`, `Geist`, `Instrument Serif`).
- **Body & field data:** `Source Sans 3` (weights 400–700) — Adobe's humanist sans-serif built for high legibility on phones outdoors, with open counters, clear `1 / I / l` distinction, and clean tabular numerals (`font-variant-numeric: tabular-nums`) without slashed zeros.
- **Offline fallback:** `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`.

---

## 4. Main Components

1. **Opening Splash Screen (Modelled on `cleanup-crew-demo-poster.jpg`):** Full-viewport solid `#140F0D` intro featuring the animated [Logo.vue](../../web/src/components/Logo.vue) draw-in, `Cleanup Crew Matcher`, and *"After the banjir, who goes where?"* (EN) / *"Selepas banjir, siapa ke mana?"* (BM), fading cleanly into the hero (click anywhere to dismiss early, `Replay splash` under the demo video, and automatically skipped under `prefers-reduced-motion: reduce`).
2. **Full-Bleed Looping Photo Hero (Landing):** Edge-to-edge photographic hero where the 4 flood-damaged house photos (`R2`, `R1`, `B3`, `R3` at 1200px) crossfade gently on a loop behind a high-contrast dark scrim (`> 11:1` text contrast), carrying only the crisp 2-line headline, a single short explanatory sentence, and `Try the demo` / `Watch 27s demo` actions on top — plus a whisper-quiet credit line and Pause control along the bottom edge (paused automatically under `prefers-reduced-motion: reduce`).
3. **Dedicated 27-Second Demo Section (Landing):** Sits in its own clean white/surface band (`#walkthrough-section`) immediately below the Hero, holding the embedded 720p `cleanup-crew-demo.mp4` walkthrough (`cleanup-crew-demo-poster.jpg`), a restrained dark `Play walkthrough` trigger, and `Replay splash`, so the hero photography and demo video never compete visually.
3. **Unified Masthead & Underline Service Navigation (MYDS + GOV.UK):** Single consistent header bar across Landing and workspace screens with [Logo.vue](../../web/src/components/Logo.vue), quiet `EN | BM · Dark/Light` text toggles, and underline navigation (`Landing`, `Dashboard`, `Job cards`, `Team approval`). Desktop workspace adds a minimal left rail separated by a single `1px` vertical rule.
4. **IBM Carbon Status Indicators (no pills):** Every status pairs a **distinct geometric shape** with plain dark text so state is never communicated by colour alone and no two states share a shape:
   - Filled circle with check (`●`) = *Ready / Completed / Approved*
   - Filled triangle with `!` (`▲`) = *Handed off / Ask first*
   - Filled diamond with `!` (`◆`) = *Warning / In progress*
   - Filled square with `×` (`■`) = *Not ready / Blocked*
   - Hollow circle (`○`) = *Not started / Optional*
5. **Photo-First Horizontal Job Dossiers + GOV.UK Warning Text + Verbatim SOP Citation (Job Cards):** Each house renders as a clean 2-column photo-and-work-order dossier with uncropped real flood photos, a bold circular `!` hazard prohibition, and an indented `3px` coral-accent blockquote quoting the exact rule from `web/public/demo/sop_sample.json` word-for-word.
6. **GOV.UK Task List (Dashboard):** Flat `1px`-divided rows showing progress through the 5 wizard steps (`1. Inputs` through `5. Ask`) with Carbon status indicators on the right.
7. **Team Approval & Live WhatsApp Preview:** Each team shows human initial avatars, rule outcomes, transport, and code checks directly above a large `50px` GOV.UK-style approval checkbox (`R1`, `B3`) or a flat **USWDS Error Alert** (`R2`, `R3`) when code checks lock approval. Checking a team live-updates the sticky authentic WhatsApp briefing preview beside it (with `Send via WhatsApp` and `Copy`).
8. **USWDS Alerts:** Flat `6px` solid left-bar strips used strictly for genuine alerts — the mandatory safety disclaimer + **call 999**, the `W04 Nadia / W10 Nadia R.` duplicate warning, and code-locked houses.
9. **Restrained Corporate Motion System:** Choreographed staggered hero text entrance triggered as the splash fades, `IntersectionObserver` scroll-triggered `18px` vertical reveals (`cubic-bezier(0.22, 1, 0.36, 1)`), subtle tabular count-up on numeric proof metrics (`97%`, `10`), a `2px` coral reading-progress hairline along the sticky header on Landing, and brisk `260ms` screen transitions — all disabled cleanly under `prefers-reduced-motion: reduce`.

---

## 5. What Was Taken From Which Reference

| Reference | What was used in this redesign |
|---|---|
| **MYDS (`design.digital.gov.my` / `govtechmy/myds`)** | Pure white light-mode canvas, calm neutral dark theme, `1px` hairline dividers, quiet left-rail navigation with `3px` active left bar, flat underline service tabs. |
| **GOV.UK Warning text** | Circular `!` icon + bold plain-text hazard prohibitions on Job Cards (replacing boxed/striped hazard cards). |
| **GOV.UK Task list** | 5-step operation progress list on the Coordinator Dashboard and 5-step workflow list on Landing. |
| **GOV.UK Check answers** | Summary-list `<dl>` layout on Team Approval (`Rule outcome`, `Team`, `Transport`, `Code checks`) before the coordinator ticks approve. |
| **USWDS Alert** | Flat `8px` left-accent alert strip for the disclaimer/999 notice, duplicate-volunteer warning, and code-blocked teams. |
| **Carbon Status indicators** | Distinct geometric shapes (circle, triangle, diamond, square, hollow circle) paired with plain inline text instead of coloured pill badges. |
| **Crisis Cleanup (web v4)** | Work-order table on Dashboard (`Date · Operation · Houses · Status · Action`) and flat house work-order sheets on Job Cards (photo + caption, work list, tools, bulky waste, status). |
| **Canada.ca crisis content checklist** | Explicit Malaysia timestamp (`Updated 16 Dec 2026, 11:42 MYT`), short direct sentences, mobile-first vertical reading order. |
| **The Shape of AI / Google PAIR / Microsoft HAX** | Verbatim SOP citation blockquotes with verification note, transparent code-check outcomes for every team, and the *"Change the plan"* one-sentence correction/re-plan input — without noisy AI/model-name badges. |
| **Portal Bencana (NADMA) / InfoBanjir / MERCY Malaysia** | Natural Malaysian Bahasa Melayu flood terminology (*banjir*, *selut*, *papan suis*, *Bilik Gerakan Bencana Daerah*, *hubungi 999*) grounded in `web/src/i18n/ms.ts`. |
| **NN/G on glassmorphism** | Complete removal of frosted glass blur and photo backdrops for outdoor phone readability. |
| **Instrument Sans + Source Sans 3** | Authoritative neo-grotesque display paired with open-aperture humanist body text for high outdoor phone legibility without slashed zeros. |
| **WCAG 2.2 quick reference** | AA+ contrast in light and dark themes, `≥ 44px` touch targets, visible `3px` keyboard focus ring, `prefers-reduced-motion`, icon/shape + text on every status. |
| **Wikimedia Commons (`web/public/demo/real/CREDITS.md`)** | Real flood photos `R1.jpg`, `R2.jpg`, `R3.jpg` with clean `<figcaption>` credits (never overlaid on the image), plus illustrative `B3.jpg`. |

---

## 6. Content & Safety Rules Preserved

- All copy comes from `web/src/i18n/en.ts` and `web/src/i18n/ms.ts` (Malaysian BM, not Indonesian).
- Removed `"Sign-up QR"` / `"QR pendaftaran"` from Landing features.
- Never states that a house is safe; retains the full disclaimer and **"call 999"** / **"hubungi 999"**.
- Demo volunteer names (`roster_B.csv`) and house notes remain illustrative; real Wikimedia Commons photo credits are preserved verbatim.
