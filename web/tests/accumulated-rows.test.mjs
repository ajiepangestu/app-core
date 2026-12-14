import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { useAccumulatedRows } from '../dist/hooks/useAccumulatedRows.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

async function renderRowsHook(initialProps) {
  let latest
  function Harness({ rows, currentPage, serverPage }) {
    latest = useAccumulatedRows({
      rows,
      currentPage,
      serverPage,
      getRowId: (row) => row.id,
    })
    return createElement('span', null, String(latest.accumulatedRows.length))
  }

  let renderer
  await act(async () => {
    renderer = TestRenderer.create(createElement(Harness, initialProps))
  })
  return {
    renderer,
    getResult: () => latest,
    rerender: async (nextProps) => {
      await act(async () => {
        renderer.update(createElement(Harness, nextProps))
      })
    },
  }
}

test('useAccumulatedRows initializes immediately from cached SWR page 1 rows', async () => {
  const page1 = [{ id: 1 }, { id: 2 }]
  const { renderer, getResult } = await renderRowsHook({
    rows: page1,
    currentPage: 1,
    serverPage: 1,
  })

  assert.deepEqual(getResult().accumulatedRows, page1)
  assert.equal(getResult().lastLoadedPage, 1)

  await act(async () => renderer.unmount())
})

test('useAccumulatedRows appends deduplicated page 2 rows onto page 1', async () => {
  const page1 = [{ id: 1 }, { id: 2 }]
  const page2 = [{ id: 2 }, { id: 3 }, { id: 4 }]
  const { renderer, getResult, rerender } = await renderRowsHook({
    rows: page1,
    currentPage: 1,
    serverPage: 1,
  })

  await rerender({ rows: page2, currentPage: 2, serverPage: 2 })
  assert.deepEqual(getResult().accumulatedRows, [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }])
  assert.equal(getResult().lastLoadedPage, 2)

  await act(async () => renderer.unmount())
})

test('useAccumulatedRows replaces stale rows when page 1 reloads or reset is called', async () => {
  const page1 = [{ id: 1 }, { id: 2 }]
  const page2 = [{ id: 3 }]
  const freshPage1 = [{ id: 10 }]
  const { renderer, getResult, rerender } = await renderRowsHook({
    rows: page1,
    currentPage: 1,
    serverPage: 1,
  })

  await rerender({ rows: page2, currentPage: 2, serverPage: 2 })
  assert.equal(getResult().accumulatedRows.length, 3)

  await act(async () => {
    getResult().resetAccumulation()
  })
  assert.equal(getResult().lastLoadedPage, 0)

  await rerender({ rows: freshPage1, currentPage: 1, serverPage: 1 })
  assert.deepEqual(getResult().accumulatedRows, freshPage1)
  assert.equal(getResult().lastLoadedPage, 1)

  await act(async () => renderer.unmount())
})

test('useAccumulatedRows handles empty initial rows without leaving lastLoadedPage at 1', async () => {
  const { renderer, getResult, rerender } = await renderRowsHook({
    rows: [],
    currentPage: 1,
    serverPage: undefined,
  })

  assert.deepEqual(getResult().accumulatedRows, [])
  assert.equal(getResult().lastLoadedPage, 0)

  const page1 = [{ id: 1 }, { id: 2 }]
  await rerender({ rows: page1, currentPage: 1, serverPage: 1 })
  assert.deepEqual(getResult().accumulatedRows, page1)
  assert.equal(getResult().lastLoadedPage, 1)

  await act(async () => renderer.unmount())
})

test('useAccumulatedRows preserves page 1 rows when page 2 revalidates', async () => {
  const page1 = [{ id: 1, name: 'a' }, { id: 2, name: 'b' }]
  const page2 = [{ id: 3, name: 'c' }]
  const revalidatedPage2 = [{ id: 3, name: 'c-updated' }, { id: 4, name: 'd' }]
  const { renderer, getResult, rerender } = await renderRowsHook({
    rows: page1,
    currentPage: 1,
    serverPage: 1,
  })

  await rerender({ rows: page2, currentPage: 2, serverPage: 2 })
  assert.equal(getResult().accumulatedRows.length, 3)

  await rerender({ rows: revalidatedPage2, currentPage: 2, serverPage: 2 })
  assert.deepEqual(getResult().accumulatedRows, [
    { id: 1, name: 'a' },
    { id: 2, name: 'b' },
    { id: 3, name: 'c-updated' },
    { id: 4, name: 'd' },
  ])
  assert.equal(getResult().lastLoadedPage, 2)

  await act(async () => renderer.unmount())
})


test('useAccumulatedRows ignores stale page 2 response after resetAccumulation while waiting for page 1', async () => {
  const page1 = [{ id: 1 }, { id: 2 }]
  const page2 = [{ id: 3 }]
  const stalePage2 = [{ id: 3, updated: true }]
  const freshPage1 = [{ id: 10 }, { id: 11 }]
  const { renderer, getResult, rerender } = await renderRowsHook({
    rows: page1,
    currentPage: 1,
    serverPage: 1,
  })

  await rerender({ rows: page2, currentPage: 2, serverPage: 2 })
  assert.equal(getResult().accumulatedRows.length, 3)

  await act(async () => {
    getResult().resetAccumulation()
  })
  assert.equal(getResult().lastLoadedPage, 0)

  // Stale page 2 revalidation arrives while currentPage has already been reset to 1.
  await rerender({ rows: stalePage2, currentPage: 1, serverPage: 2 })
  assert.deepEqual(getResult().accumulatedRows, [
    { id: 1 },
    { id: 2 },
    { id: 3 },
  ])
  assert.equal(getResult().lastLoadedPage, 0)

  // Once fresh page 1 arrives, accumulatedRows resets cleanly to page 1.
  await rerender({ rows: freshPage1, currentPage: 1, serverPage: 1 })
  assert.deepEqual(getResult().accumulatedRows, freshPage1)
  assert.equal(getResult().lastLoadedPage, 1)

  await act(async () => renderer.unmount())
})
