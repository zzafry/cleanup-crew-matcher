# Market research: who else solves this, and what we do differently

Researched 16 Dec 2026 using public product pages, support documentation and vendor comparison pages. Everything about competitors below is from their own published material; nothing is from a hands-on trial, so treat competitor rows as "what they advertise", not "what we measured". Our own column is backed by code in this repo and by the eval runs recorded in [`docs/v2/PLAN.md`](v2/PLAN.md).

Content from external sources was rephrased for compliance with licensing restrictions.

---

## 1. What we actually are

Cleanup Crew Matcher is a **post-flood clean-up planner for one NGO coordinator**. It takes house photos, a volunteer roster and the NGO's own safety rules, and produces: a job card per house, hazards handed off to qualified people with an SOP citation, teams whose every hard rule is re-checked by code, a coordinator approval gate, and a WhatsApp briefing per approved team.

The thing to notice when comparing: we are not a volunteer **database**, and not a **map of work orders**. We sit in the gap between them, on the decision a coordinator makes on the morning of the clean-up: *who goes to which house, and is that safe?* Nothing in the market we found does that specific decision.

## 2. The market map

The space splits into four groups. Only groups A and B compete for the same moment in the coordinator's day.

### A. The real incumbent: spreadsheet + WhatsApp

This is what the NGOs in our problem statement do today, and it is the honest baseline for the landing page. A roster in Excel or a paper list, a WhatsApp group, and the coordinator's memory of who is certified and who is available. It costs nothing, needs no onboarding and everyone already knows it. It fails exactly where safety matters: an expired first-aid certificate, a 17-year-old, someone free only in the afternoon. Our eval exists because this baseline has no checks at all.

**Where they beat us:** zero setup, zero cost, works for a coordinator with three volunteers and one house.

### B. Disaster work-order coordination

**Crisis Cleanup** ([crisiscleanup.org](https://www.crisiscleanup.org/), open source: [CrisisCleanup/crisiscleanup-4-web](https://github.com/CrisisCleanup/crisiscleanup-4-web)) is the most established tool in this group and the closest thing to a direct competitor. Survivors call a hotline, volunteers enter the request as a work order on a shared map, and relief organisations claim cases and close them. Its own documentation describes the design goal as collaborative accountability between organisations that do not take orders from each other, rather than command-and-control. Its support pages also say it is most useful when damage is spread over a large area, and that a single organisation working a small area usually does not need it. Free, and by their published figures it has handled hundreds of thousands of volunteers across many countries and disasters.

Also in this group: **Zelos** (task channels and field chat for disaster response), **Ushahidi** (crowdsourced incident mapping), **Sahana Eden** and **KoboToolbox** (humanitarian data collection; Kobo added AI translation and open-text analysis in its Nov 2026 update), and a long tail of hackathon projects (ReliefConnect, FloodSense, PULSE) chasing the same AI-dispatch idea we are.

**Where they beat us:** multi-organisation coordination, deduplication across agencies, a map, a public intake hotline, years of real deployments, and a volunteer-facing mobile experience. We have none of those.

**Where we differ:** their unit of work is a *case on a map, claimed by an organisation*. Ours is a *team of named people checked against named rules*. Crisis Cleanup does not decide who inside your organisation goes, and does not check your safety rules. That is the whole of our product.

### C. Volunteer management platforms

**Rosterfy**, **Better Impact**, **Golden**, **VolunteerHub**, **Bloomerang Volunteer**, **SignUpGenius**. These are volunteer lifecycle systems: recruitment, onboarding, shift scheduling, hours tracking, reporting. Rosterfy publishes automated onboarding workflows with background-check and working-with-children-check validation, and credential expiry alerts; Better Impact tracks background checks as "Qualifications" with optional renewal dates and permissions over who can view them. Rosterfy's own comparison material also makes a point of data residency (local hosting as an enterprise/government requirement), which is the same argument we make about ap-southeast-5.

**Where they beat us:** everything around the clean-up. Recruitment funnels, volunteer self-service portals, hours and impact reporting, CRM and donor integrations, APIs, mobile apps, support, and credential tracking that is continuous rather than per-operation. For an organisation with 500+ volunteers across a year of programmes, they are the right system and we are not a substitute.

**Where we differ:** these platforms screen at **onboarding** and schedule by **shift and preference**. They check that a volunteer is cleared to be a volunteer, then let them sign up for a slot. They do not read a damaged-house photo, do not compose a team against a hazard, and do not re-verify every rule at the moment of assignment against a specific clean-up date. Credential expiry alerts are a reminder email, not a block on a team being marked ready.

### D. AI damage assessment

**ZestyAI**, **CAPE Analytics**, **Tomorrow.io**. Aerial and satellite imagery plus machine learning to score property risk and damage, sold to property and casualty insurers for underwriting and pricing. Different buyer, different question (what is this property worth / how exposed is it), different data (aerial imagery at portfolio scale). Relevant only as evidence that photo-based damage assessment is a proven technique. They do not touch volunteer safety or assignment.

## 3. Point-by-point: us versus the closest alternatives

| Capability | Cleanup Crew Matcher | Spreadsheet + WhatsApp | Crisis Cleanup and similar | Rosterfy / Better Impact / Golden |
|---|---|---|---|---|
| Reads a house photo and writes the job to be done | Yes, per house, with tasks, tools, crew size and hours | No | No, text work orders entered by a caller | No |
| Lists hazards volunteers must not touch | Yes, by category with a hand-off to a qualified trade | No | Not generated; can be typed into notes | No |
| Hazard cites your own safety SOP | Yes, section plus an exact quote, and the quote is verified against the document before it is shown | No | No | No |
| Decides which named volunteers form each team | Yes, AI proposes, code decides | Manual | Organisations claim cases; who goes is decided offline | Volunteers self-select shifts, or an admin assigns |
| Hard rules enforced at assignment time | Yes, by code: age, exact-age questions, certificate validity on the clean-up date, full-session availability, one team per person, max team size, required roles, structural block | Human memory | No rule engine | Screening at onboarding; expiry alerts; not a per-assignment block |
| A team that breaks a rule can be marked ready | Never, code demotes it and names what failed | Possible | n/a | Possible, depending on configuration |
| Human approval before any team is dispatched | Required, and recorded in an audit log | Informal | Organisation claims a case | Varies |
| Re-plan after a change | One sentence, affected teams only, every rule re-checked, about 3 s | Redo by hand | Reassign the case | Edit the shift |
| Roster intake from a photo of a paper list | Yes, plus CSV, Excel, PDF, Word | n/a | No | CSV import and self-registration |
| Ready-to-send WhatsApp briefing per team | Yes | Written by hand | No | Email and SMS templates |
| Bahasa Melayu throughout | Yes, Malaysian Malay, all screens | n/a | Partly, depends on deployment | Mostly English-first |
| Phone and IC masked before the AI sees the text | Yes, Bedrock Guardrails with a local fallback | n/a | n/a | n/a, no AI step on roster text |
| Data hosted in Malaysia | Yes, ap-southeast-5 | On the coordinator's laptop | Hosted abroad | Hosted abroad, regional options vary |
| Opens with no signal | Yes, installable, last operation cached | Yes, the file is local | Needs a connection | Needs a connection |
| Cost to start | Free, demo needs no sign-up | Free | Free | Paid subscription |
| Multi-organisation coordination and dedup | **No** | No | **Yes, this is their core** | Partly, multi-entity programmes |
| Volunteer-facing app and self-service portal | **No** | No | Yes | **Yes** |
| Recruitment, hours tracking, impact reporting, CRM | **No** | No | Partly | **Yes** |
| Map of affected area | **No** | No | **Yes** | No |
| Public intake hotline for survivors | **No** | No | **Yes** | No |
| Track record in real disasters | **No, demo data only** | n/a | **Yes, many years** | Yes, in volunteer programmes |

## 4. The honest summary of the difference

**One sentence:** every other tool either stores volunteers or tracks cases; we are the only one that composes the team and refuses to call it ready until code has checked every safety rule against that specific clean-up day.

Three things nobody else in this market does:

1. **A rule engine separate from the AI.** [`backend/lambda/engine.py`](../backend/lambda/engine.py) decides eligibility and team readiness in Python. The AI only extracts facts from the roster. This is why we can put a number on it (73/75 safety checks on the eval suite) and why a team that breaks a rule is structurally incapable of being marked ready.
2. **SOP citations that are verified, not generated.** `sop.verify` keeps a citation only when the quoted text really appears in the uploaded SOP, and fixes the section number when the quote lives elsewhere. Hallucinated rule references are dropped before the coordinator sees them.
3. **Photo to briefing in one pass, under a minute,** with the coordinator approval gate in the middle. The competition's workflows all assume a human has already written down what needs doing.

Three things we should stop pretending about:

1. We have **no real deployment**. Crisis Cleanup's numbers are real; ours are an eval suite on fictional data.
2. We handle **one organisation, up to 10 houses**. Crisis Cleanup is built for hundreds of organisations across a region.
3. We have **no volunteer-facing side at all** since the sign-up link was removed on 8 Dec 2026. Volunteers receive a WhatsApp message and nothing more.

## 5. What we should improve

Ordered by how much it closes a gap a competitor would raise, against how much work it is.

### Worth doing next

| # | Improvement | Why | Closes the gap with |
|---|---|---|---|
| 1 | **Map view of the operation** | Every tool in group B leads with a map; we show a list. Houses already carry an area and a distance from the surau. A simple pin map of houses, colour-coded by readiness, with team home villages, would also make the transport rule visible instead of narrated. | Crisis Cleanup, Ushahidi |
| 2 | **Volunteer availability without a roster round-trip** | Today the coordinator maintains the roster by hand after the sign-up link was dropped. A read-only per-volunteer confirmation (a link that only answers "can you make Sunday 8–12?") would fix the staleness that causes most re-plans, without rebuilding a volunteer portal. | Rosterfy, Better Impact, Golden |
| 3 | **Continuous certificate expiry warnings** | We only catch an expired certificate when it blocks a team on the day. Rosterfy and Better Impact both advertise expiry alerts ahead of time. A saved roster already has the dates, so a "3 certificates expire before your next clean-up" card on the dashboard is nearly free. | Rosterfy, Better Impact |
| 4 | **Carry learning across operations** | Each operation starts cold. Which volunteers actually turned up, who led well, which houses needed a second visit, none of it feeds the next plan. Even a simple attendance tick per briefed team would make the second operation better than the first. | Volunteer management platforms, whose value is longitudinal |
| 5 | **Export the plan as data, not only as a printout** | We print to PDF. A CSV or JSON of teams and assignments lets a district office merge our plan with whatever they already run, and is the cheapest possible answer to "does it integrate". | All of group C, which sell on APIs |
| 6 | **Second-opinion check on hazards** | Each house is assessed once by one model. For the hazards that block a house (structural) a cheap second pass, or an explicit confidence band, would make the 73/75 number sturdier and the "Not ready" calls easier for a coordinator to trust. | Nobody, this is defending our own main claim |

### Worth considering later

| # | Improvement | Why |
|---|---|---|
| 7 | **More than one organisation on one flood** | The single biggest structural difference from Crisis Cleanup. Two NGOs working the same kampung today would double-assign houses and never know. A shared house list with claims, even without their volunteers being visible to each other, would be the first step. |
| 8 | **Scale past 10 houses** | A real district flood is hundreds of houses. The 10-house cap is an architectural choice (one worker Lambda job); batching by zone would lift it. |
| 9 | **Volunteer confirmation back from WhatsApp** | Briefings go out and nothing comes back. A reply channel ("on my way", "can't make it") closes the loop and feeds improvement #2. |
| 10 | **Offline for more than one operation** | We cache one. A coordinator at a relief centre with three concurrent clean-ups has the wrong one cached. |
| 11 | **Resident-facing intake** | Crisis Cleanup's hotline is how work orders arrive. Ours arrive because a coordinator photographed a house. A simple resident request form would change who has to walk the village. |
| 12 | **Accessibility and low-end device audit** | Claimed, not measured. Screen reader, keyboard-only and a 3-year-old Android on 3G, with the results written down, since "works in the field" is a core claim. |

### Explicitly not worth doing

Recruitment funnels, donor CRM, hours tracking and impact dashboards. Group C does these well, they are a year of work, and they are not the decision we exist to improve. If an NGO needs them, the right answer is an export (improvement #5) into the platform they already pay for.

---

## Sources

- Crisis Cleanup: [product site](https://www.crisiscleanup.org/), [support: is it a good fit](https://crisiscleanup.zendesk.com/hc/en-us/articles/200596493-Is-Crisis-Cleanup-a-Good-Fit), [support: claiming policy](https://crisiscleanup.zendesk.com/hc/en-us/articles/227036588-Claiming-and-Downloading-Policy), [source code](https://github.com/CrisisCleanup/crisiscleanup-4-web), [Government Technology on the mapping tool](https://www.govtech.com/em/disaster/Crisis-Cleanup-Mapping-Tool.html)
- Rosterfy: [automation and compliance](https://www.rosterfy.com/solutions/automation-ai/), [comparison pages](https://www.rosterfy.com/au-en/compare/)
- Better Impact: [background checks and qualifications](https://support.betterimpact.com/en/articles/8429304-comprehensive-guide-to-background-checks)
- Golden: [Golden vs Rosterfy](https://goldenvolunteer.com/golden-vs-rosterfy/)
- Zelos: [disaster response volunteer coordination](https://getzelos.com/au/volunteer-disaster-response)
- KoboToolbox: [introduction](https://support.kobotoolbox.org/welcome.html), [Nov 2026 feature update](https://community.kobotoolbox.org/t/nov-2026-feature-update/79440)
- Sahana Eden: [Sahana Foundation](https://sahanafoundation.org/)
- ZestyAI: [property insights](https://zesty.ai/products/property-insights) · Tomorrow.io: [platform](https://www.tomorrow.io/)
- Malaysia context: [NADMA Disaster Portal](https://www.malaysia.gov.my/en/personas/volunteers/membantu-mangsa-bencana/nadma-disaster-portal), [Rakan NADMA](https://www.malaysia.gov.my/en/personas/volunteers/membantu-mangsa-bencana/nadma-partners), [MERCY Malaysia](https://mercy.org.my/)
