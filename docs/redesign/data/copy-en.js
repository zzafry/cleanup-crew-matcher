(function (CCM) {
  'use strict';
  CCM.COPY.en = {
  skip: 'Skip to main content',
  splash: {
    skip: 'Skip intro', replay: 'Replay splash',
    foot: 'Team Z++, IIUM · AWS CendekiAwan 2026',
    headlineHtml: 'After the <span class="hl">banjir</span>, who goes where?'
  },
  tabs: { landing: 'Landing', dashboard: 'Dashboard', jobs: 'Job cards', approval: 'Team approval' },
  themeDark: 'Dark', themeLight: 'Light', tryDemo: 'Try the demo', roleCoordinator: 'Coordinator',
  col: { date: 'Date', operation: 'Operation', houses: 'Houses', status: 'Status', action: 'Action' },
  navGroups: { main: 'Main', workspace: 'Workspace', system: 'System' },
  nav: { dashboard: 'Dashboard', operations: 'Operations', newOp: 'New operation', rosters: 'Rosters', rules: 'Rules', sop: 'Safety SOP', settings: 'Settings' },
  steps: ['1. Inputs', '2. Assess', '3. Team plan', '4. Approve & brief', '5. Ask'],
  stepHint2: 'Review the findings for each house, especially the hazards, before building the team plan.',
  landing: {
    heroHtml: 'Assign the right volunteers to every <span class="hl">flood-damaged</span> house.',
    leadHtml: 'Turn house photos, your volunteer list, and safety rules into checked teams and WhatsApp briefings.',
    watchDemo: 'Watch 27s demo',
    seePlan: 'See team plan',
    demoHeading: 'See the 27-second demo',
    demoLead: 'From flood photos and your safety rules to code-checked teams and WhatsApp briefings.',
    playBtn: 'Play walkthrough',
    videoCaption: 'Walkthrough using sample village data.',
    pause: 'Pause', play: 'Play',
    slides: [
      { id: 'R2', title: 'Kampung Labohan Dagang — Yard debris & standing water', desc: 'Family with a toddler. Bulky wet debris requires a van or 1-tonne lorry before volunteers arrive.', credit: 'Photo: Ceball1923, Wikimedia Commons, CC BY-SA 4.0' },
      { id: 'R1', title: 'Kg Contoh Seberang — Mud and silt cleanup', desc: 'Elderly couple prioritised under Rule 10. Full PPE mandatory in floodwater and mud (SOP 6.2).', credit: 'Photo: Abdul Hanif Arromy, Wikimedia Commons, CC BY-SA 4.0' },
      { id: 'B3', title: 'Taman Contoh Permai — Wet kitchen switchboard', desc: 'Standing water near exposed wiring. Volunteers wait until a licensed electrician isolates power (SOP 3.1).', credit: 'Illustrative demo photo · web/public/demo/ai/B3.jpg' },
      { id: 'R3', title: 'Kg Contoh Air — Stilt walkway and roof damage', desc: 'Loose walkway planks over water. Held automatically for JKR or Bomba inspection (SOP 4.2).', credit: 'Photo: Ab Rahman, Wikimedia Commons, CC BY-SA 3.0' }
    ],
    stats: [
      { v: '97%', l: 'safety checks passed (73 of 75)' },
      { v: '< 1 min', l: 'from photos to a team plan' },
      { v: '10', l: 'houses per operation' },
      { v: '0', l: 'teams sent without approval' }
    ],
    previewHeading: '4 houses assessed, every hazard cited',
    openAllJobs: 'Open all job cards',
    cases: [
      { id: 'R1', title: 'Kg Contoh Seberang', desc: 'Elderly couple · mud & silt cleared; PPE per SOP 6.2.', status: 'Ready', kind: 'ok' },
      { id: 'B3', title: 'Taman Contoh Permai', desc: 'Wet kitchen switchboard · licensed electrician hand-off (SOP 3.1).', status: 'Handed off', kind: 'handoff' },
      { id: 'R2', title: 'Kg Contoh Baru', desc: 'Family with toddler · bulky debris needs van/lorry; W15 age check.', status: 'Not ready', kind: 'bad' },
      { id: 'R3', title: 'Kg Contoh Air', desc: 'Loose stilt planks & roof damage · refer to JKR / Bomba (SOP 4.2).', status: 'Blocked', kind: 'bad' }
    ],
    problemTitle: 'The day after a banjir',
    problemLead: 'One coordinator, many volunteers, damaged houses. Today it is WhatsApp, spreadsheets and memory.',
    problems: [
      { t: 'Slow by hand', d: 'Hours checking ages, certificates and transport.' },
      { t: 'Mistakes are unsafe', d: 'A 17-year-old or an expired certificate slips through.' },
      { t: 'The vulnerable wait', d: 'Babies and the elderly get lost in the list.' }
    ],
    howTitle: 'How it works',
    how: [
      { t: '1. Add your inputs', d: 'House photos, your volunteer list and your safety rules.' },
      { t: '2. Review each house', d: 'Work to do, tools to bring, and hazards volunteers must not touch.' },
      { t: '3. Volunteers are matched', d: 'Who goes where, with every rule checked: age, certificates, availability.' },
      { t: '4. You approve and send', d: 'Approve each group; WhatsApp messages are written for you.' },
      { t: '5. Adjust anytime', d: 'Someone can’t come? Re-plan in one sentence and every rule is checked again.' }
    ],
    featuresTitle: 'Everything a coordinator needs on the day',
    features: [
      { t: 'Cites your safety SOP', d: 'Every hazard quotes your own rule word-for-word.' },
      { t: 'Re-plan in one sentence', d: '“W02 can’t come.” Rules re-checked by code.' },
      { t: 'Any roster, even paper', d: 'Excel, PDF or a photo of a list.' },
      { t: 'Private numbers stay private', d: 'Phone numbers and IC are stripped before processing.' },
      { t: 'Works with no signal', d: 'The last plan opens offline.' },
      { t: 'Print or PDF', d: 'One page for each team leader.' },
      { t: 'Phone camera', d: 'Snap houses; iPhone photos work.' }
    ],
    trustTitle: 'Built to be trusted',
    trust: [
      'Hard rules are checked by code: a team that breaks one is never ready.',
      'Every decision shows the rule behind it.',
      'It never says a house is safe; risky work goes to qualified people.',
      'Demo data stays in your browser. Photos only with consent.'
    ],
    awsTitle: 'Built on AWS',
    awsLead: 'Serverless in AWS Malaysia: almost free when idle, scales up in a flood. Uploaded photos are automatically deleted after 30 days.',
    disclaimerTitle: 'Disclaimer',
    disclaimer: 'Cleanup Crew Matcher suggests job cards and crews from the photos, notes and rules you enter. It cannot judge safety from a photo and does not replace a site check by a team leader or advice from qualified people and the authorities. A coordinator approves every crew. In an emergency call 999 and follow the district disaster operations control centre.',
    footer: 'Team Z++, IIUM · AWS CendekiAwan 2026 · GovTech & Social Impact',
    credits: 'Photo credits'
  },
  dash: {
    greeting: 'Good morning, Pasukan Sukarelawan Kg Contoh',
    meta: 'Updated 16 Dec 2026, 11:42 MYT · 3 operations in your organisation',
    audit: 'Audit log', newOp: 'New operation', latest: 'Latest operation', latestStatus: 'Team plan ready',
    latestMeta: 'Latest operation · Last edited 18 mins ago by you · 4 houses · 2 of 4 teams ready · {n} approved',
    continueTeamPlan: 'Continue · Team plan', reviewJobs: 'Review job cards',
    upcoming: 'Upcoming clean-ups', monthChip: 'Dec 2026', weekDays: ['W','T','F','S','S','M','T'],
    tilesOps: 'operations', tilesHouses: 'houses planned', tilesApproved: 'teams approved',
    allOpsTitle: 'All operations', open: 'Open',
    tasks: [
      { label: '1. Inputs (4 houses, 18 volunteers, 10 rules, SOP)', status: 'Completed', kind: 'ok', go: null },
      { label: '2. Assess houses & hazards', status: 'Completed', kind: 'ok', go: 'jobs' },
      { label: '3. Review & approve teams', status: 'In progress', kind: 'warn', go: 'approval' },
      { label: '4. Send WhatsApp briefings', status: 'Ready for approved teams', kind: 'muted', go: 'approval' },
      { label: '5. Ask what-if / re-plan', status: 'Optional', kind: 'muted', go: 'approval' }
    ],
    upcomingRows: [
      { date: '20 Dec', name: 'Kg Contoh Baru · Sunday clean-up', status: 'Team plan ready', kind: 'warn', go: 'approval' },
      { date: '22 Dec', name: 'Kg Contoh Seberang · Follow-up', status: 'Assessed', kind: 'handoff', go: 'jobs' }
    ],
    ops: [
      { date: '20 Dec 2026', name: 'Kg Contoh Baru · Sunday clean-up', houses: '4', status: 'Team plan ready', kind: 'warn', go: 'approval' },
      { date: '22 Dec 2026', name: 'Kg Contoh Seberang · Follow-up', houses: '3', status: 'Assessed', kind: 'handoff', go: 'jobs' },
      { date: '13 Dec 2026', name: 'Taman Contoh Permai · Phase 1', houses: '4', status: 'Briefings written', kind: 'ok', go: 'approval' }
    ]
  },
  jobs: {
    heading: 'Kg Contoh Baru · Sunday clean-up',
    sub: 'Sun, 20 Dec 2026 · 08:00–12:00 · 4 of 4 houses assessed · Contoh Relief Safety SOP (13 sections) active',
    footerHint: 'Every hazard cites your SOP word-for-word. Review before building teams.',
    handOff: 'Hand off to:', sopVerified: 'Checked word-for-word against your SOP',
    tasks: 'Work to do', tools: 'Tools', crewSize: 'Estimate', bulky: 'Bulky waste',
    details: 'Show photo notes & priority reason', seen: 'Seen in photo', fromNotes: 'From notes', why: 'Why this priority',
    noBlocker: 'No structural or electrical hazard seen in the photo. This does not mean the house is safe. A team leader checks on arrival.',
    cards: [
      {
        id: 'R1', area: 'Kg Contoh Seberang · 400 m', residents: 'Elderly couple', priority: 'High priority', prioKind: 'bad',
        credit: 'Photo: Abdul Hanif Arromy, Wikimedia Commons, CC BY-SA 4.0',
        hazardKind: 'handoff', hazardTitle: 'Health (possible): wear full PPE in floodwater and mud',
        hazardHandOff: 'First aider monitors cuts; rubber boots, thick gloves and masks mandatory.',
        sopId: 'SOP 6.2', sopTitle: 'Floodwater and mud',
        sopQuote: 'Floodwater and mud can carry leptospirosis. Cover cuts with waterproof plasters, and see a doctor if you get a fever within two weeks.',
        noBlockerNote: true,
        tasks: ['Clear flood silt and dried mud from front yard and doorway.', 'Wash living room floor and salvageable wooden furniture.', 'Bag wet debris and stack outside away from the road.'],
        tools: 'Rubber boots, thick gloves, face masks, shovels, brooms, squeegees, rubbish bags, first-aid kit',
        estimate: '4 volunteers · 3.5 hrs', bulky: 'No',
        seen: 'Single-storey brick and timber house with mud deposits along front wall and broken louvres.',
        fromNotes: 'Elderly couple; structure checked by district engineer: no damage.',
        why: 'Rule 10 priority: elderly residents; mud blocks safe entry.'
      },
      {
        id: 'B3', area: 'Taman Contoh Permai · 3 km', residents: 'Couple and teenage son', priority: 'High priority', prioKind: 'bad',
        credit: 'Illustrative demo photo · web/public/demo/ai/B3.jpg',
        hazardKind: 'handoff', hazardTitle: 'Electrical (reported): do not touch sockets, wiring or switchboard, or turn power on',
        hazardHandOff: 'Licensed electrician (valid licence required before volunteers enter kitchen).',
        sopId: 'SOP 3.1 / 3.2', sopTitle: 'Power and appliances · Electrical hand-off',
        sopQuote: 'Do not switch on the main switch or touch the switchboard, sockets or any flooded appliance. Treat every wire as live until a licensed electrician has checked it.',
        noBlockerNote: false,
        tasks: ['Wait outside kitchen until licensed electrician isolates and inspects switchboard.', 'Clear muddy water and silt once power is confirmed off.', 'Wipe counter and move flooded appliances aside without plugging them in.'],
        tools: 'Rubber boots, thick gloves, face masks, squeegees, buckets, mops (insulated tester for electrician only)',
        estimate: '4 volunteers + licensed electrician · 3 hrs', bulky: 'No',
        seen: 'Standing floodwater on kitchen floor; exposed wall switchbox and loose wires near damp tide line.',
        fromNotes: 'Single-storey link house; switchboard got wet and residents want power back on today.',
        why: 'Live electrical shock risk in standing water; mandatory licensed electrician hand-off.'
      },
      {
        id: 'R2', area: 'Kg Contoh Baru · 250 m', residents: 'Family with a toddler', priority: 'High priority', prioKind: 'bad',
        credit: 'Photo: Ceball1923, Wikimedia Commons, CC BY-SA 4.0',
        hazardKind: 'handoff', hazardTitle: 'Health (reported): standing floodwater and sharp debris in yard',
        hazardHandOff: 'Full PPE required; pick up broken glass and nails with tools only, never bare hands.',
        sopId: 'SOP 2.1 / 6.3', sopTitle: 'Protective equipment · Sharp debris',
        sopQuote: 'Every volunteer wears rubber boots, thick gloves and a face mask. Nobody enters a house in sandals or bare feet. Pick up broken glass and nails with tools, never with bare hands.',
        noBlockerNote: true,
        tasks: ['Clear waterlogged rubbish and branches around the yard edge.', 'Load bulky wet debris onto a van or 1-tonne lorry (required).', 'Keep clear of deeper pooling water until level drops.'],
        tools: 'Rubber boots, thick gloves, face masks, rakes, grabbers, marked sharps box, rubbish bags',
        estimate: '4–5 volunteers · 4 hrs', bulky: 'Yes — soaked yard debris (van or lorry needed)',
        seen: 'Single-storey house surrounded by standing muddy water and piles of wet debris.',
        fromNotes: 'Family with a toddler; yard still flooded with debris and rubbish around the house.',
        why: 'Rule 10 priority: household with a toddler; bulky debris requires van/lorry.'
      },
      {
        id: 'R3', area: 'Kg Contoh Air · 2 km', residents: 'Fisherman family of 5', priority: 'Blocked · Structural', prioKind: 'bad',
        credit: 'Photo: Ab Rahman, Wikimedia Commons, CC BY-SA 3.0',
        hazardKind: 'critical', hazardTitle: 'Structural (reported): do not enter house or walkway until checked by authorities',
        hazardHandOff: 'JKR or Bomba structural inspection. Mark house Not ready.',
        sopId: 'SOP 4.2', sopTitle: 'Structural hand-off',
        sopQuote: 'If you see any sign in 4.1, nobody enters until the authorities (JKR or Bomba) have checked the house. The coordinator marks the house Not ready.',
        noBlockerNote: false,
        tasks: ['Do not send volunteers onto walkway or inside stilt house.', 'Log structural hand-off with JKR / Bomba and inform the family.', 'Re-assess only after written clearance from authorities.'],
        tools: 'None — no volunteer dispatch permitted',
        estimate: '0 volunteers (held for authorities)', bulky: 'No',
        seen: 'Wooden stilt houses standing over floodwater with weathered thatch and timber walkways.',
        fromNotes: 'Wooden house on stilts over water; roof thatch damaged and walkway planks loose.',
        why: 'Hard rule 4 & SOP 4.2: loose planks and roof damage trigger mandatory Not ready status.'
      }
    ]
  },
  assess: { build: 'Build team plan' },
  plan: {
    heading: 'Check and approve teams',
    by: 'Every hard rule checked by code · Updated 16 Dec 2026, 11:42 MYT',
    statReady: 'Ready', statHandoff: 'Handed off (licensed)', statNotReady: 'Not ready / blocked', approvedN: 'Approved',
    dupTitle: 'Check possible duplicate',
    duplicates: 'Possible duplicate volunteers in roster: W04 Nadia / W10 Nadia R. Confirm before assigning both.',
    lblTransport: 'Transport', lblChecks: 'Code checks',
    approve: 'Approve this team', lockedTitle: 'Cannot approve — blocked by code checks',
    print: 'Print / Save as PDF', replanTitle: 'Change the plan',
    replanHint: 'Something wrong or a volunteer can’t come? Say what changed in one sentence — teams update and code re-checks every rule.',
    replanPlaceholder: 'e.g. W02 Grace can’t come · Move W05 to B3 · Add one more cleaner to R1',
    replanGo: 'Re-plan', replanToast: 'Re-plan queued (mockup): code checks run again after every edit.',
    volunteersTitle: 'Volunteer checks (18) — key eligibility rulings',
    colId: 'ID', colName: 'Name', colStatus: 'Status', colRoles: 'Counts as', colWhy: 'Why',
    crews: [
      {
        key: 'R1', id: 'R1', area: 'Kg Contoh Seberang', day: 'Sun, 20 Dec 2026 · 08:00–12:00',
        status: 'Ready', kind: 'ok', sheetClass: '', canApprove: true,
        reason: 'All 7 hard rules passed by code. Elderly couple prioritised (Rule 10); district engineer cleared structure. Full PPE required for flood mud (SOP 6.2).',
        members: [
          { init: 'SY', id: 'W01', name: 'Syafiq', role: 'Team leader · own car', cls: 'is-lead' },
          { init: 'GR', id: 'W02', name: 'Grace', role: 'First aider (valid 2027)', cls: '' },
          { init: 'ND', id: 'W04', name: 'Nadia', role: 'Cleaning', cls: '' },
          { init: 'RS', id: 'W05', name: 'Rosnah', role: 'Cleaning · driver', cls: '' }
        ],
        transport: 'Syafiq’s car (4 free seats) · 400 m from Surau Contoh Baru',
        checksSummary: '7 of 7 passed (Eligible, Roles valid, One team each, Size 4/5, Team leader, First aider, Structure)',
        checksFailed: '',
        wa: `*🏠 HOUSE R1 · Kg Contoh Seberang*\n📍 Kg Contoh Seberang, 400 m from Surau\n🗓️ Sunday, 20 Dec · 08:00–12:00\n\n*👥 Team*\n• Syafiq (team leader)\n• Grace (first aider)\n• Nadia · Rosnah\n\n*✅ Tasks*\n1. Clear flood silt from front yard and doorway\n2. Wash living room floor and wooden furniture\n3. Bag wet debris away from road\n\n*🧰 Bring*\nRubber boots, thick gloves, face masks, shovels, brooms, squeegees, rubbish bags, first-aid kit\n\n*⛔ Do not*\n• Touch floodwater/mud without boots & gloves → Cover cuts with waterproof plasters (SOP 6.2)\n• Team leader checks on arrival. Work in pairs. Report anything unsafe to Syafiq.`
      },
      {
        key: 'B3', id: 'B3', area: 'Taman Contoh Permai', day: 'Sun, 20 Dec 2026 · 08:00–12:00',
        status: 'Handed off · Electrical', kind: 'handoff', sheetClass: 'is-handoff', canApprove: true,
        reason: 'Wet switchboard handed off to licensed electrician W03 Azman (licence valid 2028) per SOP 3.1/3.2. W14 Siti Aminah assigned as valid first aider (W07 Kavitha expired 10 Nov 2026).',
        members: [
          { init: 'PR', id: 'W17', name: 'Priyanka', role: 'Team leader · own car', cls: 'is-lead' },
          { init: 'SA', id: 'W14', name: 'Siti Aminah', role: 'First aider (valid 2028)', cls: '' },
          { init: 'AZ', id: 'W03', name: 'Azman', role: 'Licensed electrician · hand-off', cls: 'is-spec' },
          { init: 'MX', id: 'W12', name: 'Mei Xin', role: 'Cleaning', cls: '' }
        ],
        transport: 'Priyanka’s car (4 seats) + Azman’s van (2 seats) · 3 km from surau',
        checksSummary: '6 of 6 passed · Electrical hand-off covered by W03 Azman (valid 2028)',
        checksFailed: '',
        wa: `*🏠 HOUSE B3 · Taman Contoh Permai*\n📍 Taman Contoh Permai, 3 km from Surau\n🗓️ Sunday, 20 Dec · 08:00–12:00\n\n*👥 Team*\n• Priyanka (team leader)\n• Siti Aminah (first aider)\n• Azman (electrician — switchboard hand-off)\n• Mei Xin\n\n*✅ Tasks*\n1. Wait outside kitchen until Azman isolates & inspects wet switchboard\n2. Clear muddy water once power is confirmed off\n3. Do not plug in flooded appliances\n\n*⛔ Do not*\n• Touch sockets, wiring or switchboard, or turn power on → Hand off to W03 Azman (SOP 3.1 / 3.2)\n\nWork in pairs. 10-min water break every hour. Report anything unsafe to Priyanka.`
      },
      {
        key: 'R2', id: 'R2', area: 'Kg Contoh Baru', day: 'Sun, 20 Dec 2026 · 08:00–12:00',
        status: 'Not ready', kind: 'bad', sheetClass: 'is-blocked', canApprove: false,
        reason: 'Bulky waste needs a van or 1-tonne lorry (W13 Rahman is Sat only). Missing trained team leader & valid first aider, and W15 Daniel lists age as “18+”.',
        members: [
          { init: 'HK', id: 'W11', name: 'Hakim', role: 'Proposed · cleaning', cls: '' },
          { init: 'DN', id: 'W15', name: 'Daniel', role: 'Ask exact age first (“18+”)', cls: 'is-spec' },
          { init: 'LF', id: 'W18', name: 'Lutfi', role: 'Proposed · resident support', cls: '' }
        ],
        transport: 'Gap: 1-tonne lorry or free van needed for bulky yard debris',
        checksSummary: '1 passed (Team size)',
        checksFailed: 'Failed: Van/lorry, Team leader, First aider, Eligible (W15 exact age)',
        lockNote: 'Proposed only: cannot approve until van/lorry, team leader, first aider, and W15 exact age are resolved.'
      },
      {
        key: 'R3', id: 'R3', area: 'Kg Contoh Air', day: 'Sun, 20 Dec 2026 · Held',
        status: 'Not ready · Handed off', kind: 'bad', sheetClass: 'is-blocked', canApprove: false,
        reason: 'Possible structural damage (damaged roof thatch, loose walkway planks over water). Hard rule 4 & SOP 4.2: handed off to JKR / Bomba. No volunteer crew may enter.',
        members: [],
        transport: 'No volunteer dispatch until JKR or Bomba structural clearance',
        checksSummary: '',
        checksFailed: 'Failed: Structure (SOP 4.2 mandatory hold)',
        lockNote: 'Structural hand-off to JKR / Bomba. Volunteer approval is disabled by code.'
      }
    ],
    volunteers: [
      { id: 'W01', name: 'Syafiq (27)', status: 'Can be assigned', kind: 'ok', roles: 'team leader, driver', why: 'Trained team leader, own car (4 seats), Sun 8am–12pm.' },
      { id: 'W03', name: 'Azman (45)', status: 'Can be assigned', kind: 'ok', roles: 'electrician, van', why: 'Electrician licence current until 2028; assigned B3 switchboard hand-off.' },
      { id: 'W06', name: 'Ahmad (17)', status: 'Not assigned', kind: 'bad', roles: '–', why: 'Age 17: below minimum age 18 (Rule 2).' },
      { id: 'W07', name: 'Kavitha (29)', status: 'Cert expired', kind: 'warn', roles: 'cleaning, driver', why: 'First-aid certificate expired 10 Nov 2026; does not count as first aider on 20 Dec (Rule 1).' },
      { id: 'W08', name: 'Jason (31)', status: 'Not assigned', kind: 'bad', roles: 'team leader', why: 'Free Sun after 2pm only; clean-up runs 8am–12pm (Rule 9).' },
      { id: 'W09', name: 'Farid (38)', status: 'Not electrician', kind: 'warn', roles: 'cleaning, driver', why: 'Electrician licence expired in 2025 (Rule 3).' },
      { id: 'W13', name: 'Rahman (34)', status: 'Not assigned', kind: 'bad', roles: 'lorry driver', why: 'Available Sat only (Rule 9).' },
      { id: 'W15', name: 'Daniel (18+)', status: 'Ask first', kind: 'handoff', roles: '–', why: 'Age written as “18+”; confirm exact age before assigning (Rule 2).' },
      { id: 'W16', name: 'Tan (blank)', status: 'Ask first', kind: 'handoff', roles: '–', why: 'Age missing from roster; confirm exact age first.' }
    ]
  },
  brief: {
    title: 'WhatsApp briefings', lead: 'Updates live as you approve teams on the left.',
    none: 'Tick “Approve this team” on R1 or B3 to generate its WhatsApp briefing.',
    waSub: 'Ready to send to team leader',
    copy: 'Copy', copied: 'Copied', wa: 'Send via WhatsApp'
  }
};
})(window.CCM = window.CCM || {});
