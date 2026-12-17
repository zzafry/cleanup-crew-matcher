---
inclusion: always
---

# Product: Cleanup Crew Matcher

Team Z++ (IIUM), AWS CendekiAwan 2026, GovTech & Social Impact track.

## What it is

After a flood (*banjir*), an NGO or student-club coordinator has damaged houses, a list of volunteers and their own
safety rules. The app turns **house photos, a volunteer roster and the NGO's rules** into job cards, safety hand-offs,
rule-checked volunteer teams and WhatsApp briefings. A coordinator approves every team before it is briefed.

## Users

- **Coordinator** (main user): plans one clean-up operation, often on a phone. Example persona: Aina, 24, runs a
  30-volunteer clean-up for her university club.
- **Team leader** (Mission Day): opens a private link from the WhatsApp briefing, no account needed. Example: Syafiq, team B1.
- **Organisation admin**: invites coordinators and manages saved rosters, rules and the safety SOP.

## Main flow (the wizard)

1. **Inputs:** one photo and a line of notes per house (up to 10 houses), the roster (any file or a photo of a paper
   list), the crew rules, and optionally the NGO's safety SOP.
2. **Assess:** the AI writes a job card per house and lists hazards volunteers must not touch, citing the SOP section.
3. **Team plan:** the AI proposes crews; **code** re-checks every hard rule. A crew that breaks a rule is never "ready".
4. **Approve & brief:** the coordinator approves crews; the app writes a WhatsApp message per crew.
5. **Ask:** what-if chat ("W02 can't come. What changes?") or re-plan with one sentence.
6. **Mission Day:** team leaders report Arrived / Done / Need help, mark volunteers In or Out and report hazards with a
   photo. The coordinator sees a live board with a head-count warning and exports volunteer hours as CSV.

Two modes: a **no-login demo** (`/demo`, nothing saved on the server) and **signed-in organisations** (`/app`: saved
rosters, rules, operations, audit log, printing, offline use).

## Product principles (do not break)

- **Code decides, the AI suggests.** Hard rules (age, certificate expiry, availability, one crew per person, crew size,
  required roles, structural damage) are checked in code. Never move a hard rule into a prompt only.
- **Never say a house is safe.** Electrical, gas, structural and medical work always goes to a qualified person,
  the coordinator or the authorities. No repair instructions.
- **Never invent** volunteers, skills, certificates, residents or damage. Missing details become a question.
- **The coordinator stays in charge:** the AI proposes, a person approves. Every page shows that AI suggestions may be wrong.
- **Privacy:** phone, IC (MyKad) and email numbers are masked before text reaches the AI. No resident names, phone
  numbers or exact addresses in briefings. Photos expire after 30 days. Demo data is fictional.
- **Two languages:** plain English and Malaysian Malay (Bahasa Melayu as used in Malaysia, e.g. *rosak*, *keadaan*,
  never Indonesian words like *rusak*, *kondisi*).
- **Phones first:** every screen works at 360-390 px wide with no sideways scrolling, and on poor connections (PWA).

## Constraints

- Hackathon sandbox: USD 20 lease; an AWS budget of USD 15 emails at 80% and 100% (C1). Pay-per-use only; no always-on servers.
- The Day 2 readiness check uses `docs/wa-review.md` (checklist IDs S1-S7, T1-T4, C1-C5, O1-O3). All Must items are Met
  and must stay Met.
- Feature modules M0-M12 and their status are in `docs/v2/PLAN.md`. Specs for recent work are in `.kiro/specs/`.
