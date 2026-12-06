import assert from 'node:assert/strict'
import { test } from 'node:test'
import { crewTitle } from '../src/lib/crew.ts'

test('crew titles name the house once', () => {
  const t = (crew: string, house_id: string) => crewTitle({ crew, house_id })
  assert.equal(t('Crew B1', 'B1'), 'Crew B1')
  assert.equal(t('Crew R2-A', 'R2'), 'Crew R2-A')
  assert.equal(t('A', 'B1'), 'A · B1')
  assert.equal(t('Crew B10', 'B1'), 'Crew B10 · B1') // B10 is another house
  assert.equal(t('-', 'B4'), 'B4')
  assert.equal(t('x', 'a.b'), 'x · a.b') // dots in an id are not regex wildcards
})
