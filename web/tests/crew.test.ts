import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sectionLabel } from '../src/lib/briefing.ts'
import { crewPhoto, crewTitle } from '../src/lib/crew.ts'

test('crew titles name the house once', () => {
  const t = (crew: string, house_id: string) => crewTitle({ crew, house_id })
  assert.equal(t('Crew B1', 'B1'), 'Team B1')
  assert.equal(t('Crew R2-A', 'R2'), 'Team R2-A')
  assert.equal(t('A', 'B1'), 'A · B1')
  assert.equal(t('Crew B10', 'B1'), 'Team B10 · B1') // B10 is another house
  assert.equal(crewTitle({ crew: 'Crew B1', house_id: 'B1' }, 'Pasukan'), 'Pasukan B1')
  assert.equal(t('-', 'B4'), 'B4')
  assert.equal(t('x', 'a.b'), 'x · a.b') // dots in an id are not regex wildcards
})

test('only the demo roster gets a profile picture', () => {
  assert.equal(crewPhoto('W01', 'Syafiq'), 'demo/crew/W01.svg')
  assert.equal(crewPhoto('w01', ' syafiq '), 'demo/crew/W01.svg')
  assert.equal(crewPhoto('W10', 'Nadia R'), 'demo/crew/W10.svg') // the roster writes "Nadia R."
  assert.equal(crewPhoto('W04', 'Nadia'), 'demo/crew/W04.svg') // W04 and W10 are different people
  assert.equal(crewPhoto('W14', 'Siti Aminah'), 'demo/crew/W14.svg')
  assert.equal(crewPhoto('W01', 'Aishah'), '') // a real roster that also starts at W01
  assert.equal(crewPhoto('W19', 'Syafiq'), '')
  assert.equal(crewPhoto('', ''), '')
})

test('SOP sections show as plain numbers', () => {
  assert.deepEqual(['§3.2', '1', '2.2', ' § 4 '].map(sectionLabel), ['3.2', '1.0', '2.2', '4.0'])
})
