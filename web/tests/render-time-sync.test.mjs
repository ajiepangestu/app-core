import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement, useState } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { useRenderTimeSync } from '../dist/hooks/useRenderTimeSync.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

function SyncHarness({ dependencies, isEnabled = true, isInitialSyncEnabled = true, onSync }) {
  const [syncCount, setSyncCount] = useState(0)
  useRenderTimeSync({
    dependencies,
    isEnabled,
    isInitialSyncEnabled,
    onSync: () => {
      setSyncCount((count) => count + 1)
      onSync()
    },
  })
  return createElement('span', null, String(syncCount))
}

async function createHarness(props) {
  let renderer
  await act(async () => {
    renderer = TestRenderer.create(createElement(SyncHarness, props))
  })
  return renderer
}

async function updateHarness(renderer, props) {
  await act(async () => {
    renderer.update(createElement(SyncHarness, props))
  })
}

function getSyncCount(renderer) {
  return Number(renderer.root.findByType('span').children[0])
}

test('initial synchronization runs once without render loops or same-value reruns', async () => {
  let syncCalls = 0
  const renderer = await createHarness({
    dependencies: ['ready'],
    onSync: () => {
      syncCalls += 1
    },
  })

  assert.equal(syncCalls, 1)
  assert.equal(getSyncCount(renderer), 1)

  await updateHarness(renderer, {
    dependencies: ['ready'],
    onSync: () => {
      syncCalls += 1
    },
  })
  assert.equal(syncCalls, 1)
  assert.equal(getSyncCount(renderer), 1)

  await updateHarness(renderer, {
    dependencies: ['changed'],
    onSync: () => {
      syncCalls += 1
    },
  })
  assert.equal(syncCalls, 2)
  assert.equal(getSyncCount(renderer), 2)

  await act(async () => renderer.unmount())
})

test('change-only synchronization skips mount and handles undefined transitions explicitly', async () => {
  let syncCalls = 0
  const onSync = () => {
    syncCalls += 1
  }
  const renderer = await createHarness({
    dependencies: [undefined],
    isInitialSyncEnabled: false,
    onSync,
  })

  assert.equal(syncCalls, 0)
  assert.equal(getSyncCount(renderer), 0)

  await updateHarness(renderer, {
    dependencies: [undefined],
    isInitialSyncEnabled: false,
    onSync,
  })
  assert.equal(syncCalls, 0)

  await updateHarness(renderer, {
    dependencies: [null],
    isInitialSyncEnabled: false,
    onSync,
  })
  assert.equal(syncCalls, 1)
  assert.equal(getSyncCount(renderer), 1)

  await updateHarness(renderer, {
    dependencies: [null],
    isInitialSyncEnabled: false,
    onSync,
  })
  assert.equal(syncCalls, 1)

  await updateHarness(renderer, {
    dependencies: [undefined],
    isInitialSyncEnabled: false,
    onSync,
  })
  assert.equal(syncCalls, 2)
  assert.equal(getSyncCount(renderer), 2)

  await act(async () => renderer.unmount())
})

test('disabled synchronization waits for enablement and does not run while closing', async () => {
  let syncCalls = 0
  const onSync = () => {
    syncCalls += 1
  }
  const renderer = await createHarness({
    dependencies: ['modal'],
    isEnabled: false,
    onSync,
  })

  assert.equal(syncCalls, 0)
  assert.equal(getSyncCount(renderer), 0)

  await updateHarness(renderer, {
    dependencies: ['modal'],
    isEnabled: false,
    onSync,
  })
  assert.equal(syncCalls, 0)

  await updateHarness(renderer, {
    dependencies: ['modal'],
    isEnabled: true,
    onSync,
  })
  assert.equal(syncCalls, 1)
  assert.equal(getSyncCount(renderer), 1)

  await updateHarness(renderer, {
    dependencies: ['modal'],
    isEnabled: false,
    onSync,
  })
  assert.equal(syncCalls, 1)

  await updateHarness(renderer, {
    dependencies: ['modal'],
    isEnabled: true,
    onSync,
  })
  assert.equal(syncCalls, 2)
  assert.equal(getSyncCount(renderer), 2)

  await act(async () => renderer.unmount())
})

test('callback identity changes alone never trigger synchronization', async () => {
  let firstCallbackCalls = 0
  let secondCallbackCalls = 0
  const renderer = await createHarness({
    dependencies: ['same'],
    onSync: () => {
      firstCallbackCalls += 1
    },
  })

  assert.equal(firstCallbackCalls, 1)

  await updateHarness(renderer, {
    dependencies: ['same'],
    onSync: () => {
      secondCallbackCalls += 1
    },
  })
  assert.equal(firstCallbackCalls, 1)
  assert.equal(secondCallbackCalls, 0)

  await updateHarness(renderer, {
    dependencies: ['changed'],
    onSync: () => {
      secondCallbackCalls += 1
    },
  })
  assert.equal(firstCallbackCalls, 1)
  assert.equal(secondCallbackCalls, 1)

  await act(async () => renderer.unmount())
})
