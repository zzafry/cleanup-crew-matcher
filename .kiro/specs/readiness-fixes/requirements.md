# Requirements: readiness fixes (Day 2 improvement)

Close the open items of the Well-Architected review (`docs/wa-review.md`, first review: 6 of 12 Must met).
Draft code exists on branch `wip/wa-review-code-fixes` (tests not updated yet).

## Requirement 1: block prompt attacks in the chat (S2, Must)
**User story:** As a coordinator, I want the chat to refuse "ignore your instructions" and harmful requests, so it stays on the clean-up plan.

Acceptance criteria
1. WHEN a chat question contains a prompt attack THEN the system SHALL reply with a short refusal instead of following it.
2. WHEN a chat question or answer contains hate, insults, sexual content or misconduct THEN the system SHALL block it.
3. The system SHALL check only the coordinator's latest question, never block house notes or rosters, and keep masking personal numbers as today.

## Requirement 2: refuse empty input (S3, Must)
**User story:** As a coordinator, I want a clear message when I forget required input, so I know what to add.

Acceptance criteria
1. WHEN a house has no photo and no notes THEN the system SHALL refuse with "Add a photo or notes for each house." before any AI call.
2. WHEN the roster is empty for a team plan THEN the system SHALL refuse with a clear message before any AI call.
3. Over-long input SHALL stay refused as today (40,000 characters per field, 4,000 per chat message).

## Requirement 3: warn the team when the app breaks (O1, Must)
**User story:** As the team, we want an email when errors appear, so we can fix them quickly.

Acceptance criteria
1. WHEN the API returns 3 or more server errors in 5 minutes THEN the system SHALL email the alert address.
2. WHEN a Lambda function crashes THEN the system SHALL email the alert address.
3. The alert address SHALL come from `ALERT_EMAIL` at deploy time and never be stored in Git.

## Requirement 4: go back to the last working version (T3, Must)
**User story:** As the team lead, I want each good deploy named, so I can roll back in one step.

Acceptance criteria
1. WHEN a deploy finishes from a clean commit THEN the system SHALL tag it `deploy-YYYYMMDD-HHMM`.
2. The README SHALL explain how to roll back (done in the docs pull request).

## Out of scope (console, team lead)
C1 budget with alerts, confirming the O1 email subscription, T4 screenshots of three uses.
