import test from 'node:test'
import assert from 'node:assert/strict'
import {
  extractProblemFieldErrors,
  extractProblemViolations,
} from '../dist/http/problem.js'

test('extractProblemViolations reads exact RFC 9457 invalid_params fields', () => {
  const problem = {
    type: 'https://example.com/validation',
    title: 'Validation failed',
    status: 400,
    invalid_params: [
      { field: 'owner_id', code: 'validation.failed.required', message: 'Owner is required' },
      { field: 'brand_id', code: 'validation.failed.required', message: 'Brand is required' },
    ],
  }

  assert.deepEqual(extractProblemViolations(problem), problem.invalid_params)
})

test('extractProblemViolations rejects malformed entries without inference', () => {
  const problem = {
    invalid_params: [
      null,
      { field: 'owner_id' },
      { code: 'validation.failed.required' },
      { field: 'brand_id', code: 'validation.failed.required' },
    ],
    errors: { owner_id: 'Legacy error must not be used' },
  }

  assert.deepEqual(extractProblemViolations(problem), [
    { field: 'brand_id', code: 'validation.failed.required' },
  ])
  assert.deepEqual(extractProblemFieldErrors(problem), {
    owner_id: 'Legacy error must not be used',
  })
})

test('extractProblemViolations does not fall back to legacy errors', () => {
  const problem = {
    errors: { owner_id: 'Legacy error must not be used' },
  }

  assert.deepEqual(extractProblemViolations(problem), [])
})

test('legacy field error parser does not treat invalid_params as errors', () => {
  const problem = {
    invalid_params: [
      { field: 'owner_id', code: 'validation.failed.required', message: 'Owner is required' },
    ],
  }

  assert.deepEqual(extractProblemFieldErrors(problem), {})
})
