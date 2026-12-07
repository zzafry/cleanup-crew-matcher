import assert from 'node:assert/strict'
import { test } from 'node:test'
import { briefing } from '../src/lib/briefing.ts'
import en from '../src/i18n/en.ts'

// a tiny stand-in for vue-i18n's t(): dotted keys into the English messages, {name} placeholders
const t = (key: string, args: Record<string, unknown> = {}) =>
  String(key.split('.').reduce((o: any, k) => o?.[k], en)).replace(/\{(\w+)\}/g, (_, k) => String(args[k]))
const settings = { date: '2026-11-15', start: '08:00', end: '12:00' } as any
const crew = { crew: 'Crew B1', house_id: 'B1', members: [{ id: 'W01', name: 'Syafiq', role: 'team leader' }, { id: 'W02', name: 'Grace', role: 'first aider' }, { id: 'W04', name: 'Nadia', role: 'cleaner' }] } as any
const card = { tasks: ['Remove wet carpet', 'Shovel mud', 'Mop'], tools: ['Boots', 'Gloves'],
  hazards: [{ category: 'electrical', hand_off_to: 'Licensed electrician; do not restore power', sop_section: '3.2' }, { category: 'electrical', hand_off_to: 'x' }] } as any

test('briefing has the sections, all members and the SOP reference', () => {
  const m = briefing(crew, card, 'B1 ; Kg Contoh Baru, 200 m from Surau ; terrace', settings, t, 'en-MY')
  assert.match(m, /^\*🏠 HOUSE B1 · Kg Contoh Baru\*\n📍 Kg Contoh Baru, 200 m from Surau\n🗓️ Sunday, 15 Nov · 08:00–12:00/)
  assert.match(m, /• Syafiq \(team leader\)\n• Grace \(first aider\)\n• Nadia\n/)
  assert.match(m, /\*🧰 Bring\*\n• Boots\n• Gloves/)
  assert.equal(m.match(/Touch sockets/g)?.length, 1) // one line per hazard type
  assert.match(m, /→ Licensed electrician \(SOP §3\.2\)/)
  assert.match(m, /Report anything unsafe to Syafiq\.$/)
})

test('a house without hazards still gets a safety line', () => {
  const m = briefing({ ...crew, members: [] }, { ...card, hazards: [] }, '', settings, t, 'en-MY')
  assert.match(m, /No hazard seen in the photo/)
  assert.match(m, /to the team leader\.$/)
})
