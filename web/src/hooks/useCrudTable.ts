'use client'

import { useCallback, useState } from 'react'
import {
  createUsePaginatedApi,
  type CountResponseShape,
  type PaginatedCountHook,
  type PaginatedListHook,
} from './usePaginatedApi.js'

export interface CrudTableRow {
  id?: number | string
}

export interface UseCrudTableConfig<
  Params extends object,
  Row extends CrudTableRow,
  CountData extends CountResponseShape,
  Meta,
  SwrConfig,
> {
  initialParams: Params
  useListHook: PaginatedListHook<Params, Row, Meta, SwrConfig>
  useCountHook?: PaginatedCountHook<Params, CountData, SwrConfig>
  deleteItem?: (id: number) => Promise<unknown>
  onDeleteError: (error: unknown) => void
  externalFilters?: string
}

/**
 * Creates a domain-neutral CRUD table controller around generated list/count hooks.
 * Column definitions, modal rendering, labels, and error reporting stay application-specific.
 */
export function createUseCrudTable<SwrConfig = Record<string, unknown>>(listConfig?: SwrConfig) {
  const usePaginatedApi = createUsePaginatedApi(listConfig)

  return function useCrudTable<
    Params extends object,
    Row extends CrudTableRow,
    CountData extends CountResponseShape = CountResponseShape,
    Meta = unknown,
  >({
    initialParams,
    useListHook,
    useCountHook,
    deleteItem,
    onDeleteError,
    externalFilters,
  }: UseCrudTableConfig<Params, Row, CountData, Meta, SwrConfig>) {
    const paginated = usePaginatedApi<Params, Row, CountData, Meta>(useListHook, initialParams, useCountHook)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)
    const [itemToEdit, setItemToEdit] = useState<Row | null>(null)
    const [itemToDelete, setItemToDelete] = useState<Row | null>(null)

    const handleCreate = useCallback(() => {
      setItemToEdit(null)
      setIsModalOpen(true)
    }, [])

    const handleEdit = useCallback((row: Row) => {
      setItemToEdit(row)
      setIsModalOpen(true)
    }, [])

    const handleDeleteClick = useCallback((row: Row) => {
      setItemToDelete(row)
      setIsDeleteOpen(true)
    }, [])

    const handleDeleteConfirm = useCallback(async () => {
      if (!itemToDelete || itemToDelete.id === undefined || !deleteItem) return
      try {
        await deleteItem(Number(itemToDelete.id))
        await paginated.mutate()
      } catch (error: unknown) {
        onDeleteError(error)
      } finally {
        setIsDeleteOpen(false)
        setItemToDelete(null)
      }
    }, [itemToDelete, deleteItem, onDeleteError, paginated.mutate])

    const closeModal = useCallback(() => setIsModalOpen(false), [])

    return {
      ...paginated,
      rows: paginated.data,
      tableData: {
        rows: paginated.data,
        meta: paginated.meta,
        totalCount: paginated.totalCount,
        countLoading: paginated.countLoading,
        callback: paginated.setParams,
        loading: paginated.loading,
        isRevalidating: paginated.isValidating,
        externalFilters,
      },
      isModalOpen,
      isDeleteOpen,
      itemToEdit,
      itemToDelete,
      setIsModalOpen,
      setIsDeleteOpen,
      closeModal,
      handleCreate,
      handleEdit,
      handleDeleteClick,
      handleDeleteConfirm,
    }
  }
}
