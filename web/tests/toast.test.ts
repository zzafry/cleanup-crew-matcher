// Run: node --test web/tests/*.test.ts  (Node 22.18+ runs TypeScript directly)
import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { dismissToast, holdToast, LIFETIME, MAX_TOASTS, releaseToast, toastError, toasts } from '../src/lib/toast.ts'

afterEach(() => { for (const x of [...toasts.value]) dismissToast(x.id) })

test('the same message twice stays one toast', () => {
  const first = toastError('No connection to the server.')
  const again = toastError('No connection to the server.')
  assert.equal(again, first)
  assert.deepEqual(toasts.value.map((x) => x.message), ['No connection to the server.'])
})

test('a burst of failures keeps only the newest few', () => {
  for (const house of ['H1', 'H2', 'H3', 'H4', 'H5']) toastError(`${house} failed`)
  assert.equal(toasts.value.length, MAX_TOASTS)
  assert.deepEqual(toasts.value.map((x) => x.message), ['H3 failed', 'H4 failed', 'H5 failed'])
})

test('an empty message still says something', () => {
  toastError('   ')
  assert.match(toasts.value[0].message, /went wrong/)
})

test('a toast clears itself, unless it is held', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const id = toastError('The crew plan could not be built.')
  t.mock.timers.tick(LIFETIME - 1)
  assert.equal(toasts.value.length, 1)
  holdToast(id) // the pointer is on it: the reader is halfway through
  t.mock.timers.tick(LIFETIME * 2)
  assert.equal(toasts.value.length, 1)
  releaseToast(id)
  t.mock.timers.tick(LIFETIME)
  assert.deepEqual(toasts.value, [])
})

test('dismissing one leaves the others', () => {
  const first = toastError('A photo could not be uploaded.')
  toastError('A photo is larger than 3 MB.')
  dismissToast(first)
  assert.deepEqual(toasts.value.map((x) => x.message), ['A photo is larger than 3 MB.'])
})
