import test from 'node:test'
import assert from 'node:assert/strict'
import { createProblemTranslator } from '../dist/http/problemTranslator.js'

const translator = createProblemTranslator({
  messages: {
    'validation.failed': 'Data tidak valid.',
    'customer.not_found': 'Pelanggan tidak ditemukan.',
  },
  violationMessages: {
    'validation.failed.name': 'Nama wajib diisi.',
    'validation.failed.required': 'Kolom ini wajib diisi.',
    'user.email_exists.email': 'Email sudah digunakan.',
  },
})

test('translateDetail prefers the message catalog and falls back to detail/title', () => {
  assert.equal(translator.translateDetail({ code: 'validation.failed', detail: 'Invalid' }), 'Data tidak valid.')
  assert.equal(translator.translateDetail({ code: 'unknown', detail: 'Raw detail' }), 'Raw detail')
  assert.equal(translator.translateDetail({ code: 'unknown' }), '')
  assert.equal(translator.translateDetail({ title: 'Fallback title' }), 'Fallback title')
})

test('translateViolation resolves field then violation code then detail', () => {
  const problem = { code: 'validation.failed', detail: 'Invalid' }
  assert.equal(
    translator.translateViolation(problem, {
      field: 'name',
      code: 'validation.failed.required',
      detail: 'required',
      pointer: '#/name',
    }),
    'Nama wajib diisi.',
  )
  assert.equal(
    translator.translateViolation(problem, {
      field: 'unknown',
      code: 'validation.failed.required',
      detail: 'required',
      pointer: '#/unknown',
    }),
    'Kolom ini wajib diisi.',
  )
  assert.equal(
    translator.translateViolation(problem, {
      field: 'unknown',
      code: 'validation.failed.custom',
      detail: 'custom',
      pointer: '#/unknown',
    }),
    'Data tidak valid.',
  )
})

test('fieldErrors maps RFC 9457 invalid_params without inferring fields', () => {
  const problem = {
    code: 'validation.failed',
    detail: 'Invalid',
    invalid_params: [
      { field: 'name', code: 'validation.failed.name', detail: 'name required', pointer: '#/name' },
      { field: 'email', code: 'validation.failed.email', detail: 'email required', pointer: '#/email' },
      { field: 'broken' },
    ],
  }

  assert.deepEqual(translator.fieldErrors(problem), {
    name: 'Nama wajib diisi.',
    email: 'Data tidak valid.',
  })
})
