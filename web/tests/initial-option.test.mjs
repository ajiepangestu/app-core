import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { useInitialOption } from '../dist/hooks/useInitialOption.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

test('useInitialOption applies the resolved option once', async () => {
  let setOption
  const resolved = { value: '1', label: 'Owner' }
  let currentResolved = null

  function Harness() {
    const [selected, setSelected] = useInitialOption(currentResolved)
    setOption = setSelected
    return createElement('span', null, selected?.label ?? '-')
  }

  let renderer
  await act(async () => {
    renderer = TestRenderer.create(createElement(Harness))
  })
  assert.equal(renderer.toJSON().children[0], '-')

  currentResolved = resolved
  await act(async () => {
    renderer.update(createElement(Harness))
  })
  assert.equal(renderer.toJSON().children[0], 'Owner')

  await act(async () => setOption({ value: '2', label: 'User choice' }))
  currentResolved = { value: '3', label: 'Late option' }
  await act(async () => {
    renderer.update(createElement(Harness))
  })
  assert.equal(renderer.toJSON().children[0], 'User choice')

  await act(async () => renderer.unmount())
})
