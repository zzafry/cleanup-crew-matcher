// Run: node --test web/tests/*.test.ts  (Node 22.18+ runs TypeScript directly)
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { appendRows, parseCsv, toCsv } from '../src/lib/csv.ts'

test('quotes, commas and new lines survive a round trip', () => {
  const rows = [['id', 'name', 'role_or_skills'], ['W05', 'Rosnah', 'cleaning, cooking'], ['W06', 'Ahmad "Mat"', 'line\nbreak']]
  assert.deepEqual(parseCsv(toCsv(rows)), rows)
  assert.deepEqual(parseCsv('a,b\r\n1,2\r\n\r\n'), [['a', 'b'], ['1', '2']])
})

test('a leading UTF-8 BOM does not become part of the first header', () => {
  assert.deepEqual(parseCsv('\uFEFFid,name,age\r\nW01,A,20\r\n'), [['id', 'name', 'age'], ['W01', 'A', '20']])
  // Only the leading BOM is a byte-order marker; the same character inside a cell is data.
  assert.deepEqual(parseCsv('name\n\uFEFFA'), [['name'], ['\uFEFFA']])
})

test('imported rows get the next free W-number', () => {
  const cur = [['id', 'name', 'age'], ['W01', 'A', '20'], ['W07', 'B', '30']]
  const out = appendRows(cur, [['', 'C', '40'], ['W01', 'D', '50'], ['X9', 'E', '60'], ['3', 'F', '70']])
  assert.deepEqual(out.slice(3).map((r) => r[0]), ['W08', 'W09', 'X9', 'W10'])
  assert.deepEqual(out[3], ['W08', 'C', '40'])
  assert.equal(appendRows([], [['', 'Z']])[0][0], 'id')
})
