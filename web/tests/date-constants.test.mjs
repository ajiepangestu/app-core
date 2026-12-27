import test from 'node:test'
import assert from 'node:assert/strict'

import { getMonthName, getYearOptions, MONTH_OPTIONS } from '../dist/constants/date.js'

test('MONTH_OPTIONS and getMonthName return Indonesian month labels', () => {
  assert.equal(MONTH_OPTIONS.length, 12)
  assert.equal(getMonthName(1), 'Januari')
  assert.equal(getMonthName(8, true), 'Agu')
  assert.equal(getMonthName(99), '')
})

test('getYearOptions returns descending range', () => {
  const years = getYearOptions(2025, 2027)
  assert.deepEqual(years, [2027, 2026, 2025])
})
