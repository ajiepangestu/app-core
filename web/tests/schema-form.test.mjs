import test from 'node:test'
import assert from 'node:assert/strict'
import { buildColumnsFromSchemaKeys, buildFieldsFromSchemaKeys } from '../dist/utils/schemaForm.js'

const getMeta = (key) => ({
  type: key === 'is_active' ? 'checkbox' : key === 'price' ? 'currency' : 'text',
  label: key.toUpperCase(),
  required: key === 'name',
  readOnly: key === 'id',
})

test('buildFieldsFromSchemaKeys maps metadata and applies overrides', () => {
  const fields = buildFieldsFromSchemaKeys(['id', 'name'], getMeta, {
    name: { placeholder: 'Enter name' },
  })
  assert.equal(fields[0].disabled, true)
  assert.equal(fields[0].readOnly, true)
  assert.equal(fields[1].required, true)
  assert.equal(fields[1].placeholder, 'Enter name')
})

test('buildColumnsFromSchemaKeys normalizes checkbox type to text and applies overrides', () => {
  const cols = buildColumnsFromSchemaKeys(['is_active', 'price'], getMeta, {
    price: { label: 'Harga' },
  })
  assert.equal(cols[0].type, 'text')
  assert.equal(cols[0].sortField, 'is_active')
  assert.equal(cols[1].type, 'currency')
  assert.equal(cols[1].label, 'Harga')
})
