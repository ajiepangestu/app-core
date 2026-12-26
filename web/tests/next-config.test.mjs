import test from 'node:test'
import assert from 'node:assert/strict'

import { createAppNextConfig, createSecurityHeaders } from '../dist/nextConfig.js'

test('createSecurityHeaders omits HSTS only in development', () => {
  const devHeaders = createSecurityHeaders({ isDevelopment: true })
  assert.equal(devHeaders.some((h) => h.key === 'Strict-Transport-Security'), false)

  const prodHeaders = createSecurityHeaders({ isDevelopment: false })
  assert.equal(prodHeaders.some((h) => h.key === 'Strict-Transport-Security'), true)
})

test('createAppNextConfig merges featurePackages and remoteImageHosts', () => {
  const cfg = createAppNextConfig({
    featurePackages: ['@/features/cars'],
    remoteImageHosts: [{ protocol: 'https', hostname: 'example.com' }],
  })
  assert.equal(cfg.output, 'standalone')
  assert.ok(cfg.experimental?.optimizePackageImports?.includes('@/features/cars'))
  assert.deepEqual(cfg.images?.remotePatterns, [{ protocol: 'https', hostname: 'example.com' }])
})
