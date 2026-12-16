# Task: design a new look for Cleanup Crew Matcher

## What you deliver
A **mockup**, not a change to the app:

- `docs/redesign/index.html`: one self-contained file (HTML, CSS, a little JS). It must open by double-click.
- `docs/redesign/NOTES.md`: the design idea, colours, fonts, the main components, and what you took from which reference.

Do not edit anything outside `docs/redesign/`. Do not read or copy `.env` files. Do not commit or push.

## The product
After a flood (*banjir*) in Malaysia, an NGO coordinator has damaged houses, a volunteer list and their own safety rules. The app turns house photos, the roster and the rules into job cards, safety hand-offs, rule-checked teams and WhatsApp briefings. **The AI proposes, code checks the hard rules, a person approves every team.**

- Users: coordinators, often on a phone, in the field. Also competition judges (AWS CendekiAwan 2026, GovTech & Social Impact, Team Z++, IIUM).
- Languages: English and Bahasa Melayu (Malaysian, not Indonesian).
- Stack: Vue 3, TypeScript, Tailwind 4.

## Read first
1. `README.md`
2. `docs/design-references.md`: the references to use. Open the links you can.
3. `web/src/style.css`: the current look
4. `web/src/i18n/en.ts` and `ms.ts`: the real screen text
5. `web/src/pages/` and `web/src/components/wizard/`: what each screen holds

## Direction
These are starting defaults. The owner may change them.

- **Replace** the current "Warm glass" look (coral accent, frosted panels over a blurred photo, Geist with Instrument Serif). Do not just recolour it.
- Keep the name, the logo (`web/src/components/Logo.vue`), the features and the meaning of the text.
- **Field use on a phone comes first:** readable outdoors, touch targets at least 44px, hazards impossible to miss.
- Avoid the usual AI-generated looks: cream with a serif and terracotta, black with neon, purple gradients, glass cards everywhere.

## Screens (phone 390px and desktop 1440px)
1. **Landing:** what it is, proof, "Try the demo".
2. **Coordinator dashboard:** latest operation, upcoming clean-ups, key numbers.
3. **Job cards:** per house, the photo, work, tools, and "volunteers must not touch" hazards with the SOP rule quoted.
4. **Team approval:** ready / not ready / handed off, the reason for each, approve button, WhatsApp briefing.

## Rules
- States use an icon and words, never colour alone. Contrast meets WCAG 2.2 AA. Respect reduced motion. Visible keyboard focus.
- Light and dark themes.
- Use real text from the i18n files and real photos from `web/public/demo/` (keep the credits in `demo/real/CREDITS.md`). Volunteer names in demos are made up.
- Do not invent numbers, customers, testimonials or features. The app never says a house is safe. Keep the disclaimer and "call 999".
- `en.ts` still lists a "Sign-up QR" feature. It was removed from the app, so do not show it.

## Before you finish
Open the file at 390px and 1440px in the Orca browser. Check that nothing overflows or overlaps, and both themes and languages work. If you cannot view screenshots, say so and list what a person should check. Report what you did not finish.
