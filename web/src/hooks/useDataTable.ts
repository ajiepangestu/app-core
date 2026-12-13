'use client'

import { useCallback, useState } from 'react'
import {
  createUsePaginatedApi,
  type CountResponseShape,
  type PaginatedCountHook,
  type PaginatedListHook,
} from './usePaginatedApi.js'

export interface TableRequestParams {
  limit: number
  page_number: number
  ordering?: string
  search?: string
  [key: string]: unknown
}

export interface UseDataTableConfig<
  Params extends object,
  Row,
  CountData extends CountResponseShape,
  Meta,
  SwrConfig,
> {
  initialParams: Params
  useListHook: PaginatedListHook<Params, Row, Meta, SwrConfig>
  useCountHook?: PaginatedCountHook<Params, CountData, SwrConfig>
  /** Maps DataTable params plus the current domain filters into API params. */
  mapParams?: (params: TableRequestParams) => Params
  externalFilters?: string
  initialSearch?: string
}

const identityParams = <Params extends object>(params: TableRequestParams): Params =>
  params as unknown as Params

/** Copies DataTable pagination/search params and merges domain-specific filters. */
export function mergeTableParams<Params extends object>(
  params: TableRequestParams,
  filters?: Partial<Params>,
): Params {
  const merged: Record<string, unknown> = {
    limit: params.limit,
    page_number: params.page_number,
  }
  if (params.ordering !== undefined) merged.ordering = params.ordering
  if (params.search !== undefined) merged.search = params.search
  if (filters) Object.assign(merged, filters)
  return merged as Params
}

/**
 * Creates a domain-neutral table controller around generated list/count hooks.
 * It owns table search state, the DataTable callback, and the props DataTable needs.
 */
export function createUseDataTable<SwrConfig = Record<string, unknown>>(listConfig?: SwrConfig) {
  const usePaginatedApi = createUsePaginatedApi(listConfig)

  return function useDataTable<
    Params extends object,
    Row,
    CountData extends CountResponseShape = CountResponseShape,
    Meta = unknown,
  >({
    initialParams,
    useListHook,
    useCountHook,
    mapParams = identityParams<Params>,
    externalFilters,
    initialSearch,
  }: UseDataTableConfig<Params, Row, CountData, Meta, SwrConfig>) {
    const paginated = usePaginatedApi<Params, Row, CountData, Meta>(useListHook, initialParams, useCountHook)
    const [search, setSearch] = useState(initialSearch ?? '')
    const [latestParams, setLatestParams] = useState<TableRequestParams | null>(null)
    const { fetchItems } = paginated

    const tableCallback = useCallback(
      (params: TableRequestParams) => {
        setLatestParams(params)
        if (params.search !== undefined) setSearch(params.search)
        return fetchItems(mapParams(params))
      },
      [fetchItems, mapParams],
    )

    return {
      ...paginated,
      search,
      setSearch,
      latestParams,
      tableCallback,
      tableData: {
        rows: paginated.data,
        meta: paginated.meta,
        totalCount: paginated.totalCount,
        countLoading: paginated.countLoading,
        callback: tableCallback,
        loading: paginated.loading,
        isRevalidating: paginated.isValidating,
        externalFilters,
      },
    }
  }
}
