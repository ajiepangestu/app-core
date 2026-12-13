import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { useAsyncAction } from '../dist/hooks/useAsyncAction.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

async function renderHook(useHook) {
  let latest
  function Harness() {
    latest = useHook()
    return createElement('span', null, String(latest.isPending ?? false))
  }

  let renderer
  await act(async () => {
    renderer = TestRenderer.create(createElement(Harness))
  })
  return { renderer, getResult: () => latest }
}

test('useAsyncAction exposes pending state and returns the action result', async () => {
  let resolveAction
  const { renderer, getResult } = await renderHook(() =>
    useAsyncAction(async (value) => {
      await new Promise((resolve) => {
        resolveAction = resolve
      })
      return value * 2
    }),
  )

  let runPromise
  act(() => {
    runPromise = getResult().run(21)
  })
  assert.equal(getResult().isPending, true)

  await act(async () => {
    resolveAction()
    await runPromise
  })

  assert.equal(await runPromise, 42)
  assert.equal(getResult().isPending, false)

  await act(async () => renderer.unmount())
})

test('useAsyncAction reports errors and swallows them when onError is provided', async () => {
  const error = new Error('failed')
  const reported = []
  const { renderer, getResult } = await renderHook(() =>
    useAsyncAction(async () => {
      throw error
    }, { onError: (value) => reported.push(value) }),
  )

  let result
  await act(async () => {
    result = await getResult().run()
  })

  assert.equal(result, undefined)
  assert.deepEqual(reported, [error])
  assert.equal(getResult().isPending, false)

  await act(async () => renderer.unmount())
})

test('useAsyncAction rethrows when no onError handler is provided', async () => {
  const error = new Error('failed')
  const { renderer, getResult } = await renderHook(() =>
    useAsyncAction(async () => {
      throw error
    }),
  )

  let rejection
  await act(async () => {
    try {
      await getResult().run()
    } catch (error) {
      rejection = error
    }
  })
  assert.match(rejection?.message ?? '', /failed/)
  assert.equal(getResult().isPending, false)

  await act(async () => renderer.unmount())
})

