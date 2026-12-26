import test from 'node:test'
import assert from 'node:assert/strict'
import { NextRequest } from 'next/server.js'

import { createAuthProxy } from '../dist/auth/proxy.js'

test('createAuthProxy rejects invalid next-action with 400 before 405 method check', () => {
  const proxy = createAuthProxy()
  const req = new NextRequest('http://localhost:3000/dashboard', {
    method: 'POST',
    headers: { 'next-action': 'invalid-action-id' },
  })
  const res = proxy(req)
  assert.equal(res.status, 400)
})

test('createAuthProxy rejects ordinary POST with 405', () => {
  const proxy = createAuthProxy()
  const req = new NextRequest('http://localhost:3000/dashboard', { method: 'POST' })
  const res = proxy(req)
  assert.equal(res.status, 405)
})

test('createAuthProxy allows publicPrefixes without auth cookies', () => {
  const proxy = createAuthProxy({ publicPrefixes: ['/nota/', '/public/'] })
  const req = new NextRequest('http://localhost:3000/nota/INV-001', { method: 'GET' })
  const res = proxy(req)
  assert.equal(res.status, 200)
  assert.ok(res.headers.get('Content-Security-Policy'))
})

test('createAuthProxy supports useNonceCsp option', () => {
  const proxy = createAuthProxy({ publicRoutes: ['/signin'], useNonceCsp: true })
  const req = new NextRequest('http://localhost:3000/signin', { method: 'GET' })
  const res = proxy(req)
  assert.equal(res.status, 200)
  const csp = res.headers.get('Content-Security-Policy') || ''
  assert.match(csp, /'nonce-[A-Za-z0-9+/=]+'/)
})
