// Run: node --test web/tests/*.test.ts
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { passwordChecks } from '../src/lib/password.ts'

const ok = (p: string) => Object.fromEntries(passwordChecks(p).map((c) => [c.key, c.ok]))

test('the checklist matches the Cognito policy: 10+ characters, a lowercase letter, a number', () => {
  assert.deepEqual(ok(''), { length: false, lower: false, number: false })
  assert.deepEqual(ok('abcdefghi1'), { length: true, lower: true, number: true })
  assert.deepEqual(ok('ABCDEFGHIJ1'), { length: true, lower: false, number: true }) // capitals alone are not enough
  assert.deepEqual(ok('abcdefghij'), { length: true, lower: true, number: false })
})
