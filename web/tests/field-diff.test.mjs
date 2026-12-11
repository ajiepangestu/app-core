import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createFieldDiffFormatter,
  parseFieldDiffEntry,
  parseObjectChanges,
} from '../dist/utils/fieldDiff.js'

const formatter = createFieldDiffFormatter({
  labels: {
    disbursement_amount: 'Jumlah Pencairan',
    settlement_date: 'Tanggal Pelunasan',
  },
})

test('field diff formatter formats currency, dates, booleans, and labels', () => {
  assert.equal(formatter.formatFieldName('disbursement_amount'), 'Jumlah Pencairan')
  assert.equal(formatter.formatFieldName('unknown_field'), 'unknown_field')
  assert.equal(formatter.formatFieldValue('disbursement_amount', 1500000).replace(/\s/g, ' '), 'Rp 1.500.000')
  assert.equal(formatter.formatFieldValue('settlement_date', '2026-12-11T10:00:00Z'), '11 Des 2026')
  assert.equal(formatter.formatFieldValue('is_external', true), 'Ya')
  assert.equal(formatter.formatFieldValue('notes', null), '-')
})

test('field diff formatter compares dates and currency numerically', () => {
  assert.equal(formatter.isFieldValueEqual('settlement_date', '2026-12-11T01:00:00Z', '2026-12-11'), true)
  assert.equal(formatter.isFieldValueEqual('disbursement_amount', '1500000', 1500000), true)
  assert.equal(formatter.isFieldValueEqual('notes', '  same ', 'same'), true)
})

test('field diff formatter delegates domain-specific formatting and equality', () => {
  const domainFormatter = createFieldDiffFormatter({
    formatValue: (key, value) => (key === 'status' && value === 'active' ? 'Aktif' : undefined),
    valuesEqual: (key, a, b) => (key === 'phone' ? String(a).replace(/\D/g, '') === String(b).replace(/\D/g, '') : undefined),
  })

  assert.equal(domainFormatter.formatFieldValue('status', 'active'), 'Aktif')
  assert.equal(domainFormatter.isFieldValueEqual('phone', '0812-3456', '08123456'), true)
})

test('field diff entry parser supports before/after wrappers and plain values', () => {
  assert.deepEqual(parseFieldDiffEntry({ before: 'old', after: 'new' }), {
    before: 'old',
    after: 'new',
    hasBefore: true,
  })
  assert.deepEqual(parseFieldDiffEntry('new'), { before: '-', after: 'new', hasBefore: false })
})

test('parseObjectChanges returns null for malformed JSON', () => {
  assert.deepEqual(parseObjectChanges('{"a":1}'), { a: 1 })
  assert.equal(parseObjectChanges('{broken'), null)
  assert.equal(parseObjectChanges(null), null)
})
