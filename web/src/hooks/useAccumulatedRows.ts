'use client'

import { useCallback, useState } from 'react'
import { useRenderTimeSync } from './useRenderTimeSync.js'

export interface UseAccumulatedRowsOptions<Row> {
  rows: Row[] | undefined
  currentPage: number
  serverPage?: number
  getRowId: (row: Row) => string | number
}

export interface UseAccumulatedRowsResult<Row> {
  accumulatedRows: Row[]
  lastLoadedPage: number
  resetAccumulation: () => void
}

/**
 * Accumulates paginated rows safely across infinite-scroll fetches and SWR cache hits.
 * Synchronizes initial cached rows immediately on mount and guards against duplicate
 * or out-of-order page appends.
 */
export function useAccumulatedRows<Row>({
  rows,
  currentPage,
  serverPage,
  getRowId,
}: UseAccumulatedRowsOptions<Row>): UseAccumulatedRowsResult<Row> {
  const [accumulatedRows, setAccumulatedRows] = useState<Row[]>(() => rows || [])
  const [lastLoadedPage, setLastLoadedPage] = useState<number>(() =>
    rows && rows.length > 0 ? (serverPage ?? currentPage) : 0,
  )

  useRenderTimeSync({
    dependencies: [rows],
    onSync: () => {
      if (!rows || (rows.length === 0 && serverPage === undefined)) return
      const batchPage = serverPage ?? currentPage
      if (batchPage === 1) {
        setLastLoadedPage(1)
        setAccumulatedRows(rows)
        return
      }
      if (lastLoadedPage === 0) {
        // Ignore stale page > 1 responses arriving after resetAccumulation()
        // (e.g. while keepPreviousData still holds page 2) or on mount expecting page 1.
        if (currentPage === 1) return
        setLastLoadedPage(batchPage)
        setAccumulatedRows(rows)
        return
      }
      if (batchPage === lastLoadedPage) {
        setAccumulatedRows((prev) => {
          const freshById = new Map(rows.map((row) => [getRowId(row), row]))
          const updated = prev.map((row) => freshById.get(getRowId(row)) ?? row)
          const existingIds = new Set(prev.map(getRowId))
          const newRows = rows.filter((row) => !existingIds.has(getRowId(row)))
          return newRows.length === 0 && updated.every((row, i) => row === prev[i])
            ? prev
            : [...updated, ...newRows]
        })
        return
      }
      setLastLoadedPage(batchPage)
      setAccumulatedRows((prev) => {
        const existingIds = new Set(prev.map(getRowId))
        const newRows = rows.filter((row) => !existingIds.has(getRowId(row)))
        return newRows.length === 0 ? prev : [...prev, ...newRows]
      })
    },
  })

  const resetAccumulation = useCallback(() => {
    setLastLoadedPage(0)
  }, [])

  return { accumulatedRows, lastLoadedPage, resetAccumulation }
}
