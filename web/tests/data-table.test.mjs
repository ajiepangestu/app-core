import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { createUseDataTable, mergeTableParams } from '../dist/hooks/useDataTable.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

const row = { id: 1, name: 'Row' }

function createListHook() {
  const calls = []
  const useListHook = (params) => {
    calls.push(params)
    return {
      data: {
        status: 200,
        data: {
          data: [row],
          meta: { pagination: { has_more: false, page_number: params.page_number, limit: params.limit } },
        },
      },
      isValidating: false,
      mutate: async () => {},
    }
  }
  return { useListHook, getCalls: () => calls }
}

function createCountHook() {
  return () => ({
    data: {
      status: 200,
      data: { data: { total: 1 } },
    },
    isValidating: false,
    mutate: async () => {},
  })
}

test('useDataTable merges DataTable and domain params through the list hook', async () => {
  const useDataTable = createUseDataTable()
  const list = createListHook()
  let latest

  function Harness() {
    const mapParams = (params) => mergeTableParams(params, { status: 'ready' })
    latest = useDataTable({
      initialParams: { limit: 20, page_number: 1, status: 'ready' },
      useListHook: list.useListHook,
      useCountHook: createCountHook(),
      mapParams,
    })
    return createElement('span', null, String(latest.data.length))
  }

  let renderer
  await act(async () => {
    renderer = TestRenderer.create(createElement(Harness))
  })
  assert.equal(latest.data.length, 1)
  assert.equal(latest.tableData.totalCount, 1)

  await act(async () => {
    await latest.tableCallback({ limit: 20, page_number: 2, ordering: '-name', search: 'abc' })
  })

  const lastCall = list.getCalls().at(-1)
  assert.deepEqual(lastCall, {
    limit: 20,
    page_number: 2,
    ordering: '-name',
    search: 'abc',
    status: 'ready',
  })
  assert.equal(latest.search, 'abc')
  assert.equal(latest.latestParams.page_number, 2)

  await act(async () => renderer.unmount())
})

test('mergeTableParams omits absent ordering/search and keeps empty search', () => {
  assert.deepEqual(mergeTableParams({ limit: 20, page_number: 1, search: '' }, { owner_id: 4 }), {
    limit: 20,
    page_number: 1,
    search: '',
    owner_id: 4,
  })
})
