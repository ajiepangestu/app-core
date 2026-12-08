import assert from 'node:assert/strict'
import test from 'node:test'
import { createBffEngine } from '../dist/server/bff.js'
import { createSecurityHeaders } from '../dist/server/security.js'

function makeCookieJar(initial = {}) {
  const store = new Map(Object.entries(initial))
  return {
    get: (name) => store.get(name),
    getAll: () => Array.from(store.entries()).map(([name, value]) => ({ name, value })),
    set: (name, value) => store.set(name, value),
    delete: (name) => store.delete(name),
    serialize: (name, value) => `${name}=${value}`,
    _store: store,
  }
}

test('createSecurityHeaders includes HSTS only in production', () => {
  const dev = new Map(createSecurityHeaders({ isDevelopment: true }).map((h) => [h.key, h.value]))
  assert.equal(dev.has('Strict-Transport-Security'), false)
  assert.equal(dev.get('X-Frame-Options'), 'DENY')

  const prod = new Map(createSecurityHeaders({ isDevelopment: false }).map((h) => [h.key, h.value]))
  assert.equal(prod.get('Strict-Transport-Security'), 'max-age=63072000; includeSubDomains')
})

test('createBffEngine deduplicates concurrent refresh token rotations', async () => {
  let refreshCalls = 0
  const engine = createBffEngine({
    cookies: {
      accessToken: 'km_access_token',
      refreshToken: 'km_refresh_token',
      csrfToken: 'km_csrf_token',
      userInfo: 'km_user',
    },
    getSecret: () => 'super-secret-test-key-32-chars-long',
    getBackendUrls: () => ['http://backend.local'],
    isProduction: () => false,
    fetchImpl: async () => {
      refreshCalls += 1
      await new Promise((r) => setTimeout(r, 20))
      return new Response(
        JSON.stringify({
          access: 'new-access',
          refresh: 'new-refresh',
          access_expires: Math.floor(Date.now() / 1000) + 900,
          refresh_expires: Math.floor(Date.now() / 1000) + 86400,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    },
  })

  const cookiesA = makeCookieJar({ km_refresh_token: 'old-refresh' })
  const cookiesB = makeCookieJar({ km_refresh_token: 'old-refresh' })
  const [resA, resB] = await Promise.all([engine.ensureAccessToken(cookiesA), engine.ensureAccessToken(cookiesB)])

  assert.equal(refreshCalls, 1)
  assert.equal(resA.accessToken, 'new-access')
  assert.equal(resB.accessToken, 'new-access')
  assert.equal(cookiesA.get('km_refresh_token'), 'new-refresh')
})
