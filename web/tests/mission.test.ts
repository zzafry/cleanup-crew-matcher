// Run: node --test web/tests/*.test.ts
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hours, hoursCsv, hoursRows } from '../src/lib/mission.ts'
import type { LiveCrew } from '../src/lib/types'

const IN = Date.parse('2026-12-20T08:05:00+08:00') / 1000
const crew = (people: LiveCrew['people'], name = 'Syafiq'): LiveCrew => ({
  crew_id: 'Crew 1|B1', status: 'done', status_at: 0, updated: 0, expires: 0, hazards: [], people,
  snapshot: { crew: 'Crew 1', house_id: 'B1', day: '', area: '', tasks: [], tools: [], hazards: [], members: [{ id: 'W01', name, role: 'team leader' }] },
})

test('hours round to the nearest quarter hour', () => {
  assert.equal(hours(IN, IN + 3 * 3600 + 7 * 60), '3') // 3 h 7 min
  assert.equal(hours(IN, IN + 3 * 3600 + 8 * 60), '3.25') // 3 h 8 min
  assert.equal(hours(IN), '') // still inside: no hours yet
  assert.equal(hours(IN, IN - 60), '')
})

test('one row per volunteer with Malaysian times, date, DUN and Parlimen', () => {
  const rows = hoursRows([crew({ W01: { in: IN, out: IN + 4 * 3600 } })], { date: '2026-12-20', dun: 'N.25 Contoh', parlimen: 'P.100 Contoh' })
  assert.deepEqual(rows[1], ['W01', 'Syafiq', 'team leader', 'B1', 'Crew 1', '08:05', '12:05', '4', '2026-12-20', 'N.25 Contoh', 'P.100 Contoh'])
})

test('a volunteer never marked in still gets a row, with blank times', () => {
  assert.deepEqual(hoursRows([crew({})], {})[1].slice(5, 8), ['', '', ''])
})

test('cells that would run as spreadsheet formulas are neutralised', () => {
  assert.equal(hoursRows([crew({}, '=HYPERLINK("x")')], {})[1][1], `'=HYPERLINK("x")`)
  assert.match(hoursCsv([crew({}, 'Ahmad, "Mat"')], {}), /"Ahmad, ""Mat"""/) // quoted, comma kept in one cell
})
