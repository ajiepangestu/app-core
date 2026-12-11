import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { createUseCrudTable } from '../dist/hooks/useCrudTable.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

const row = { id: 7, name: 'Sample row' }

function createListHook() {
  let mutateCalls = 0
  const useListHook = () => ({
    data: {
      status: 200,
      data: {
        data: [row],
        meta: { pagination: { has_more: false } },
      },
    },
    isValidating: false,
    mutate: async () => {
      mutateCalls += 1
    },
  })
  return { useListHook, getMutateCalls: () => mutateCalls }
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

async function renderCrudHarness(config) {
  const useCrudTable = createUseCrudTable()
  let latestResult

  function CrudHarness() {
    latestResult = useCrudTable({
      initialParams: { page_number: 1, limit: 20, search: '' },
      useCountHook: createCountHook(),
      ...config,
    })
    return createElement('span', null, String(latestResult.rows.length))
  }

  let renderer
  await act(async () => {
    renderer = TestRenderer.create(createElement(CrudHarness))
  })
  return { renderer, getResult: () => latestResult }
}

test('CRUD factory preserves list data and create/edit/delete state transitions', async () => {
  const list = createListHook()
  const deletedIds = []
  const { renderer, getResult } = await renderCrudHarness({
    useListHook: list.useListHook,
    deleteItem: async (id) => {
      deletedIds.push(id)
    },
    onDeleteError: () => assert.fail('Unexpected delete error'),
  })

  assert.equal(getResult().rows[0].id, 7)
  assert.equal(getResult().tableData.totalCount, 1)

  await act(async () => getResult().handleCreate())
  assert.equal(getResult().isModalOpen, true)
  assert.equal(getResult().itemToEdit, null)

  await act(async () => getResult().handleEdit(row))
  assert.equal(getResult().itemToEdit, row)

  await act(async () => getResult().handleDeleteClick(row))
  assert.equal(getResult().isDeleteOpen, true)
  assert.equal(getResult().itemToDelete, row)

  await act(async () => getResult().handleDeleteConfirm())
  assert.deepEqual(deletedIds, [7])
  assert.equal(list.getMutateCalls(), 1)
  assert.equal(getResult().isDeleteOpen, false)
  assert.equal(getResult().itemToDelete, null)

  await act(async () => renderer.unmount())
})

test('CRUD factory reports delete errors and still closes the delete dialog', async () => {
  const deleteError = new Error('Delete rejected')
  const reportedErrors = []
  const { renderer, getResult } = await renderCrudHarness({
    useListHook: createListHook().useListHook,
    deleteItem: async () => {
      throw deleteError
    },
    onDeleteError: (error) => {
      reportedErrors.push(error)
    },
  })

  await act(async () => getResult().handleDeleteClick(row))
  await act(async () => getResult().handleDeleteConfirm())

  assert.deepEqual(reportedErrors, [deleteError])
  assert.equal(getResult().isDeleteOpen, false)
  assert.equal(getResult().itemToDelete, null)

  await act(async () => renderer.unmount())
})
