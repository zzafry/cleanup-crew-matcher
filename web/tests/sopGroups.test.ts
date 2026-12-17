import test from 'node:test'
import assert from 'node:assert/strict'
import { clauseLabel, filterChapters, groupSop, isProhibition, outlineClauses, splitLead } from '../src/lib/sopGroups.ts'

const sop = {
  title: 'Sample SOP',
  sections: [
    { id: '1', title: 'Purpose', text: 'This SOP applies to every volunteer.' },
    { id: '2.1', title: 'Protective equipment', text: 'Wear boots and gloves.' },
    { id: '2.2', title: 'Volunteers under 18', text: 'Volunteers under 18 may only clean outside.' },
    { id: '3.1', title: 'Power and appliances', text: 'Do not switch on the main switch.' },
    { id: '3.2', title: 'Electrical hand-off', text: 'Report fallen power lines to TNB.' },
    { id: '8', title: 'Reporting', text: 'Report any injury the same day.' },
  ],
  chapters: [{ id: '2', title: 'Protective equipment and volunteers' }, { id: '3', title: 'Electrical safety' }],
}

test('groups sections into chapters 1.0-8.0 with sub-clauses', () => {
  const ch = groupSop(sop)
  assert.deepEqual(ch.map((c) => c.label), ['1.0', '2.0', '3.0', '8.0'])
  assert.equal(ch[0].title, 'Purpose')
  assert.equal(ch[0].heading?.id, '1')
  assert.deepEqual(ch[0].clauses, [])
  assert.equal(ch[1].title, 'Protective equipment and volunteers')
  assert.deepEqual(ch[1].clauses.map((c) => c.id), ['2.1', '2.2'])
  assert.equal(ch[2].title, 'Electrical safety')
  assert.equal(ch[3].title, 'Reporting')
})

test('falls back to a generic chapter when the SOP has no chapter metadata', () => {
  const ch = groupSop({ title: 'Uploaded', sections: [{ id: '4.1', title: 'Cracks', text: 'Cracks in walls.' }] })
  assert.equal(ch.length, 1)
  assert.equal(ch[0].label, '4.0')
  assert.equal(ch[0].title, '')
  assert.equal(ch[0].clauses[0].label, '4.1')
})

test('chapter headings and clause labels keep the stored numbering', () => {
  assert.equal(clauseLabel('1'), '1.0')
  assert.equal(clauseLabel('2.2'), '2.2')
  assert.equal(clauseLabel('§ 3.1'), '3.1')
  const ch = groupSop(sop)
  assert.deepEqual(outlineClauses(ch[1]).map((c) => c.label), ['2.1', '2.2'])
  assert.deepEqual(outlineClauses(ch[0]).map((c) => c.label), ['1.0'])
})

test('search matches chapter titles, clause titles and text', () => {
  const ch = groupSop(sop)
  assert.deepEqual(filterChapters(ch, 'electrical').map((c) => c.label), ['3.0'])
  assert.deepEqual(filterChapters(ch, 'gloves').map((c) => c.label), ['2.0'])
  assert.deepEqual(filterChapters(ch, 'zzz').map((c) => c.label), [])
  assert.equal(filterChapters(ch, '  ').length, 4)
})

test('prohibitions are detected and the leading word is split off for emphasis', () => {
  assert.equal(isProhibition('Do not switch on the main switch.'), true)
  assert.equal(isProhibition('Never lift heavy items.'), true)
  assert.equal(isProhibition('Wear rubber boots.'), false)
  assert.deepEqual(splitLead('Do not touch the switchboard.'), { lead: 'Do not', rest: ' touch the switchboard.' })
  assert.deepEqual(splitLead('Wear boots.'), { lead: '', rest: 'Wear boots.' })
})
