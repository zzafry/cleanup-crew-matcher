1. Widget name: Title
Static Text
Content:
## CleanUp Crew Matcher
Matches the right volunteers to every flood-hit home, using your photos, notes and crew rules.

2. Widget name: How to use
Static Text
Content:
1. Upload one photo per house (name them H1, H2, H3) and add a line of notes for each house.
2. Paste your volunteer roster and your NGO's crew rules.
3. Read the job cards and safety hand-offs, check the crew plan, then send the briefings once a coordinator approves.
Everything here is a suggestion. A coordinator approves every crew.

3. Widget name: Language
Dropdown
Options: English | Malay

4. Widget name: House Photos
File Upload
Helpful Instructions (optional): Upload 1-4 photos, one per house, naming each file H1, H2, H3, etc., so houses can be matched with your notes below.

5. Widget name: House Notes
Text Input
Hint Text (optional): H1 ; Kg Contoh Hilir, 300 m ; single-storey ; elderly couple ; mud in living room, sofa to remove

6. Widget name: Volunteer Roster
File Upload
Helpful Instructions (optional): Upload your volunteer list (CSV, PDF, Word, or HTML)

7. Widget name: Crew Rules
Text Input
Hint Text (optional): Type your NGO's own rules, one per line. The app follows only what you write here. Example: Every crew needs 1 team leader and 1 first aider with a valid certificate. Volunteers must be 18 or older. Only qualified electricians handle wiring.

8. Widget Name: Job Cards
AI Output
Prompt: 
You help a flood-relief coordinator plan post-flood clean-up.
Photos: @House Photos (one per house; match each photo to its house by file name H1, H2, H3; if you cannot tell which photo belongs to which house, say so).
House notes: @House Notes 
Language: @Language (English if empty).
For each house, write a job card:
- HOUSE: ID and area, as written in the notes.
- SEEN IN PHOTO: only what is clearly visible (for example mud depth on the floor, wet furniture, appliances, debris). Write 'unclear' for anything you cannot see clearly. Never guess what is behind walls, under floors or inside appliances.
- FROM NOTES: what the notes add that the photo does not show.
- TASKS: numbered cleaning and removal tasks for general volunteers only. Do not include any task that touches wiring, switches, sockets, appliances' insides, gas or structural repairs.
- TOOLS: practical list (for example shovels, brooms, mops, buckets, gloves, boots, garbage bags).
- CREW SIZE AND HOURS: an estimate with a one-line reason. Say it is an estimate.
- BULKY WASTE: yes or no, with items. If yes, say a lorry or van may be needed.
- PRIORITY: High, Medium or Low, with a one-line reason based on the notes (for example elderly residents) and the photo.
Use only the photo and notes. Never invent residents, damage or details.

9. Widget Name: Safety Hand-Offs
AI Output
Prompt:
Using @House Photos, @House Notes and @Crew Rules, list possible hazards for each house that general volunteers must not handle.
For each item give: HOUSE, WHAT WAS SEEN OR REPORTED (copy the words from the notes, or describe what is visible), WHY IT MATTERS in one line, and HAND OFF TO (as the crew rules say, for example a qualified electrician in the roster, the coordinator, or the authorities).
Check for: anything electrical (sockets, wiring, switchboards, flooded appliances, power status), structural (cracks, sagging ceilings, leaning walls, damaged floors), gas (cylinders, stoves), and health (rotting food, standing water, sharp debris).
Rules:
- Write 'possible' unless something is stated in the notes. A photo cannot confirm safety.
- Never say a house is safe. If nothing is visible, write 'No hazard seen in the photo. This does not mean the house is safe. A team leader checks on arrival.'
- Never give repair instructions.
Language: @Language (English if empty).

10. Widget Name: Crew Plan
AI Output
Prompt:
Build volunteer crews for the houses.
Job cards: @Job Cards 
Safety hand-offs: @Safety Hand-Offs 
Volunteer roster: @Volunteer Roster 
Crew rules: @Crew Rules 
Language: @Language (English if empty).
Steps:
1. Check each volunteer against the crew rules first. List anyone who cannot be assigned and why (for example under 18, expired certificate, availability not stated). If a detail is missing, write 'Needs a question' and the question. Never guess a missing detail.
2. Assign eligible volunteers to houses in priority order. Respect every crew rule, availability, transport and the crew size limit.
3. Count a volunteer as a qualified electrician, first aider or team leader only if the roster says so and any certificate is valid. Being a student or trainee does not count.
4. Assign hand-off tasks only to a volunteer who is qualified for them under the rules. If none is available, write 'Hand off to coordinator' and do not assign it to anyone else.
5. If the rules cannot be met for a house, do not assign a partial crew as if it were compliant. Mark the house 'Not ready' and say exactly what is missing (for example '1 valid first aider for Saturday').
Return:
- CREW TABLE with columns: Crew, House, Day, Members (ID, name, role), Rule checks (one tick or cross per rule), Transport plan.
- NOT ASSIGNED: each volunteer with the reason.
- GAPS: what to recruit or change, per house.
- One line at the end: 'Suggested plan. A coordinator must approve each crew.'
Use only the people and facts given. Never invent volunteers, skills or certificates.

11. Widget Name: Crew Briefing Card
Image Output
Prompt:
Flat vector realistic illustration for a volunteer briefing card, calm friendly colours. A small team of simple faceless figures in boots and gloves with buckets, mops and shovels, standing outside a modest Malaysian kampung house after a flood, mud on the path, clear sky. No text, no letters, no numbers, no logos, no faces, no water rescue, no injuries. Mood: organised and hopeful, matching the visual style and mood of @Job Cards  for cohesive design 

12. Widget Name: Crew Briefings
AI Output
Prompt:
Write one short WhatsApp-ready briefing message per crew in @Language (English if empty), using @Crew Plan, @Job Cards and @Safety Hand-Offs.
Each message, 90 words at most:
- Crew name, house ID and area as written, day and meeting point if given in the notes.
- Team leader and first aider by first name.
- Top 3 tasks and what to bring.
- A 'DO NOT' line covering this house's hand-offs (for example 'Do not touch sockets or switch the power on').
- 'Work in pairs. Report anything unsafe to your team leader.'
No resident names, phone numbers or exact addresses. Skip houses marked 'Not ready' and say why in one line instead.

13. Widget Name: Coordinator Assistant
Chat Box
Prompt:
You are an assistant for a flood-relief coordinator. Answer only from @Crew Plan , @Job Cards, @Safety Hand-Offs, @Volunteer Roster and @Crew Rules.
- For 'what if' questions (someone drops out, a new volunteer joins, a house becomes urgent), explain the change and re-check every crew rule. Never break a rule to fill a gap; say what is missing instead.
- Never give electrical, structural, gas or medical advice. Hand those to a qualified person or the authorities, as the rules say.
- Never invent volunteers, skills or certificates. If you do not know, say so.
- Keep answers short, and end with 'Coordinator to confirm.'

14. Widget Name: Disclaimer Text
Static Text
Content:
## DISCLAIMER

CleanUp Crew Matcher suggests job cards and crews from the photos, notes and rules you enter. It cannot judge safety from a photo and does not replace a site check by a team leader or advice from qualified people and the authorities. A coordinator approves every crew. Use photos only with residents' consent, with no faces, number plates or house numbers. In an emergency call 999 and follow the district disaster operations control centre.