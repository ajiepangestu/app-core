import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { useFileDownload } from '../dist/hooks/useFileDownload.js'
import { saveDownloadResponse } from '../dist/utils/download.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

async function renderHook(useHook) {
  let latest
  function Harness() {
    latest = useHook()
    return createElement('span', null, String(latest.isDownloading ?? false))
  }

  let renderer
  await act(async () => {
    renderer = TestRenderer.create(createElement(Harness))
  })
  return { renderer, getResult: () => latest }
}

test('useFileDownload tracks activeKey, prevents concurrent downloads, and resets on completion', async () => {
  let resolveFirst
  let secondCalled = false
  const { renderer, getResult } = await renderHook(() => useFileDownload())

  assert.equal(getResult().isDownloading, false)
  assert.equal(getResult().activeKey, null)

  let firstPromise
  act(() => {
    firstPromise = getResult().download(
      () =>
        new Promise((resolve) => {
          resolveFirst = resolve
        }),
      'row-1',
    )
  })

  assert.equal(getResult().isDownloading, true)
  assert.equal(getResult().activeKey, 'row-1')

  await act(async () => {
    await getResult().download(async () => {
      secondCalled = true
    }, 'row-2')
  })

  assert.equal(secondCalled, false)
  assert.equal(getResult().activeKey, 'row-1')

  await act(async () => {
    resolveFirst()
    await firstPromise
  })

  assert.equal(getResult().isDownloading, false)
  assert.equal(getResult().activeKey, null)

  await act(async () => renderer.unmount())
})

test('useFileDownload resets activeKey and isDownloading after error', async () => {
  const reported = []
  const err = new Error('network error')
  const { renderer, getResult } = await renderHook(() =>
    useFileDownload({ onError: (e) => reported.push(e) }),
  )

  await act(async () => {
    await getResult().download(async () => {
      throw err
    }, 'row-err')
  })

  assert.deepEqual(reported, [err])
  assert.equal(getResult().isDownloading, false)
  assert.equal(getResult().activeKey, null)

  await act(async () => renderer.unmount())
})

test('saveDownloadResponse throws response.data on non-200 status', () => {
  const problem = { title: 'Not Found', status: 404 }
  assert.throws(
    () =>
      saveDownloadResponse(
        { status: 404, data: problem, headers: new Headers() },
        'fallback.pdf',
      ),
    (err) => err === problem,
  )
})

test('saveDownloadResponse throws on empty blob', () => {
  assert.throws(
    () =>
      saveDownloadResponse(
        { status: 200, data: new Blob([]), headers: new Headers() },
        'fallback.pdf',
      ),
    /Downloaded file is empty\./,
  )
})

test('saveDownloadResponse uses fallback filename and triggers download', () => {
  const originalWindow = globalThis.window
  const originalDocument = globalThis.document

  let clicked = false
  let removed = false
  let revokedHref = null
  const createdLink = {
    href: '',
    download: '',
    click() {
      clicked = true
    },
    remove() {
      removed = true
    },
  }

  globalThis.window = {
    URL: {
      createObjectURL: () => 'blob:mock-url',
      revokeObjectURL: (href) => {
        revokedHref = href
      },
    },
    setTimeout: (fn) => {
      fn()
      return 1
    },
  }
  globalThis.document = {
    createElement: () => createdLink,
    body: {
      appendChild: () => {},
    },
  }

  try {
    saveDownloadResponse(
      {
        status: 200,
        data: new Blob(['hello'], { type: 'text/plain' }),
        headers: new Headers(),
      },
      'fallback-report.xlsx',
    )

    assert.equal(createdLink.href, 'blob:mock-url')
    assert.equal(createdLink.download, 'fallback-report.xlsx')
    assert.equal(clicked, true)
    assert.equal(removed, true)
    assert.equal(revokedHref, 'blob:mock-url')
  } finally {
    globalThis.window = originalWindow
    globalThis.document = originalDocument
  }
})
