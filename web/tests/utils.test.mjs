import test from 'node:test'
import assert from 'node:assert/strict'
import { debounce } from '../dist/utils/debounce.js'
import { isChunkLoadError, tryDeploymentReload } from '../dist/utils/deploymentRecovery.js'

test('debounce delays and cancels pending invocation', async () => {
  let count = 0
  const fn = debounce(() => {
    count += 1
  }, 30)

  fn()
  fn()
  fn.cancel()
  await new Promise((resolve) => setTimeout(resolve, 60))
  assert.equal(count, 0)

  fn()
  await new Promise((resolve) => setTimeout(resolve, 60))
  assert.equal(count, 1)
})

test('isChunkLoadError detects Next.js chunk errors', () => {
  assert.equal(isChunkLoadError(new Error('Loading chunk 123 failed.')), true)
  assert.equal(isChunkLoadError({ name: 'ChunkLoadError', message: 'boom' }), true)
  assert.equal(isChunkLoadError(new Error('Network timeout')), false)
})

test('tryDeploymentReload respects cooldown window', () => {
  const store = new Map()
  const storage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v)
    },
  }
  let reloads = 0
  let now = 100000
  const opts = {
    storage,
    now: () => now,
    isOnline: () => true,
    onReload: () => {
      reloads += 1
    },
  }

  assert.equal(tryDeploymentReload(opts), true)
  assert.equal(reloads, 1)
  now += 5000
  assert.equal(tryDeploymentReload(opts), false)
  assert.equal(reloads, 1)
  now += 20000
  assert.equal(tryDeploymentReload(opts), true)
  assert.equal(reloads, 2)
})
