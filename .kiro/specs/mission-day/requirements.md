# Requirements: Mission Day (Day 2 improvement)

Level: Standard (a new screen and feature). Must work in the live demo by 16:15 on 17 Dec 2026.

## One-page plan
- **Problem:** after the briefings are sent, the coordinator cannot see what happens in each house. Hazards found on site
  (a wet switchboard, a cracked wall) reach them late, by WhatsApp voice note, and nobody counts who is still inside a
  house at the end. Today the app stops at "briefings sent".
- **User:** the volunteer coordinator of a small NGO or student club (example: Aina, 24, runs a 30-volunteer clean-up
  in Kg Contoh for her university club, on her phone). Second user: each team leader (example: Syafiq, team B1).
- **What will change:** each team leader gets a private link in the WhatsApp briefing. They tap Arrived, Done or Need
  help, mark each volunteer In or Out, and report a hazard with a photo and a note. Amazon Bedrock judges the hazard,
  quotes the organisation's own safety SOP and tells the coordinator what to do. The coordinator sees every house live
  on one "Mission Day" board, gets a head-count warning, and exports volunteer hours and roles (CSV) that a youth
  programme such as Sahabat MADANI could use for certificates.
- **How we will show it:** (1) open the approved demo operation, press "Start Mission Day"; (2) open team B1's link on
  a second phone, tap Arrived and mark 4 volunteers In; (3) report "water dripping into the kitchen switchboard" with a
  photo: the board turns red with "Stop work, licensed electrician, SOP 3.1"; (4) tap Done and mark everyone Out: the
  card turns green; (5) press "Export hours" and show the CSV.
- **Done when:** the 5 demo steps work on the live app on two phones; every requirement below passes its test; the
  three typical uses (assess a house, build a team plan, ask the chat) still work; `docs/wa-review.md` stays 12/12 Must.

## Requirement 1: start Mission Day and share team-leader links
**User story:** As a coordinator, I want one private link per approved team, so team leaders can report without an account.

1. WHEN the coordinator presses "Start Mission Day" on a saved operation with approved crews THE SYSTEM SHALL create one
   link per approved crew and add it to that crew's WhatsApp briefing.
2. THE SYSTEM SHALL make each link a random token of at least 128 bits that expires 24 hours after the operation's end time.
3. WHEN a link is expired or unknown THE SYSTEM SHALL show "This link has expired. Ask your coordinator for a new one."
   and reveal no operation data.
4. A link SHALL show only its own crew: house name, task list, hazards with SOP citations, and member names. It SHALL
   never show phone numbers, IC numbers or other crews.

## Requirement 2: team-leader status and head-count
**User story:** As a team leader, I want big buttons on my phone, so I can report in seconds with muddy hands.

1. WHEN a team leader taps Arrived, Done or Need help THE SYSTEM SHALL save the status with the time and show it on the
   coordinator's board within 10 seconds.
2. WHEN a team leader marks a volunteer In or Out THE SYSTEM SHALL save the time for that volunteer.
3. THE SYSTEM SHALL refuse Done while any volunteer of that crew is still In, with "Mark everyone Out first."
4. The team-leader page SHALL work on a 360 px wide phone, in Bahasa Melayu and English, with buttons at least 48 px high.

## Requirement 3: AI hazard check (Amazon Bedrock)
**User story:** As a coordinator, I want a hazard found on site to reach me with clear advice from our own SOP, so I can stop unsafe work at once.

1. WHEN a team leader reports a hazard with a note (required, at most 500 characters) and an optional photo THE SYSTEM
   SHALL send it to Claude Haiku 4.5 with the organisation's SOP and return: severity (stop work / caution), hazard
   category, what to do, who to call, and the SOP section and quote.
2. WHEN the note names electricity, gas, structure or chemicals THE SYSTEM SHALL set severity to "stop work" in code,
   whatever the model answers (same word list as `hazard_floor`).
3. WHEN the model does not answer within 22 seconds THE SYSTEM SHALL save the report as "stop work, check needed" and
   show "The AI is busy. The hazard is saved and the coordinator is warned."
4. THE SYSTEM SHALL mask phone and IC numbers in the note with the existing PII guardrail before the model call, cap the
   answer with `maxTokens`, and keep the prompt in `backend/lambda/prompts.py`.
5. THE SYSTEM SHALL never say a house or area is safe.

## Requirement 4: coordinator Mission Day board
**User story:** As a coordinator, I want every house on one screen, so I know where to go first.

1. THE SYSTEM SHALL show one card per crew with: house, status (Not started, On site, Done, Need help, Stop work),
   people In, and the time of the last update, refreshing at least every 10 seconds.
2. WHEN a crew reports Need help or a stop-work hazard THE SYSTEM SHALL move its card to the top and mark it red with an icon and text, not colour alone.
3. WHEN the operation's end time has passed and any volunteer is still In THE SYSTEM SHALL show "N people still in at
   <house>" at the top of the board.
4. WHEN a crew has sent no update for 45 minutes while On site THE SYSTEM SHALL mark it "No update for 45 min".

## Requirement 5: hours and roles export
**User story:** As a coordinator, I want each volunteer's hours and role, so the club or a youth programme can issue certificates.

1. WHEN the coordinator presses "Export hours" THE SYSTEM SHALL download a CSV with: volunteer ID, name, role, house,
   time in, time out, hours (to 0.25 h), operation date, and state and district when set.
2. The CSV SHALL contain no phone numbers or IC numbers.
3. THE SYSTEM SHALL let the coordinator set the state (optional, one of the 13 states and 3 federal territories) and the district
   (Daerah, optional free text, at most 60 characters) on the operation.

## Out of scope today
Push notifications, maps, the after-photo comparison, editing the plan from the team-leader page, any real connection
to Sahabat MADANI (pitch it as "could plug into"; never claim a partnership).
