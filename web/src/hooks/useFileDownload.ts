'use client'

import { useCallback, useState } from 'react'
import { useAsyncAction, type UseAsyncActionOptions } from './useAsyncAction.js'

export type UseFileDownloadOptions = UseAsyncActionOptions

export interface UseFileDownloadResult<Key> {
  isDownloading: boolean
  activeKey: Key | null
  download: (task: () => Promise<void>, key?: Key) => Promise<void>
}

/**
 * Serializes client-side file downloads and exposes the active row key for
 * per-row spinners. The actual blob saving stays in `utils/download`.
 */
export function useFileDownload<Key = string>(options: UseFileDownloadOptions = {}): UseFileDownloadResult<Key> {
  const [activeKey, setActiveKey] = useState<Key | null>(null)
  const { isPending, run } = useAsyncAction(
    async (task: () => Promise<void>, key: Key | null) => {
      setActiveKey(key)
      try {
        await task()
      } finally {
        setActiveKey(null)
      }
    },
    options,
  )

  const download = useCallback(
    async (task: () => Promise<void>, key?: Key) => {
      await run(task, key ?? null)
    },
    [run],
  )

  return { isDownloading: isPending, activeKey, download }
}
