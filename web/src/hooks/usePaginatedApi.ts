'use client'

import { useCallback, useMemo, useState } from 'react'

export interface PaginatedQueryMeta {
  page?: number
  limit?: number
  total?: number
  total_pages?: number
  [key: string]: unknown
}

export interface CountResponseShape {
  total?: number
  [key: string]: unknown
}

type PaginatedPayload<Item, Meta extends PaginatedQueryMeta> = {
  data?: Item[]
  meta?: Meta
}

type ListResponse<Item, Meta extends PaginatedQueryMeta> =
  | {
      status: 200
      data: PaginatedPayload<Item, Meta>
    }
  | {
      status: number
      data: unknown
    }

type ListHookResult<Item, Meta extends PaginatedQueryMeta> = {
  data?: ListResponse<Item, Meta>
  isValidating: boolean
  error?: unknown
  mutate: () => Promise<unknown>
}

export type PaginatedListHook<Params extends object, Item, Meta extends PaginatedQueryMeta, SwrConfig> = (
  params?: Params,
  options?: { swr?: SwrConfig },
) => ListHookResult<Item, Meta>

type CountEnvelopePayload<CountData> = {
  data?: CountData
}

type CountApiResponse<CountData> =
  | {
      status: 200
      data: CountEnvelopePayload<CountData>
    }
  | {
      status: number
      data: unknown
    }

type CountHookResult<CountData> = {
  data?: CountApiResponse<CountData>
  isValidating: boolean
  error?: unknown
  mutate: () => Promise<unknown>
}

export type PaginatedCountHook<Params extends object, CountData, SwrConfig> = (
  params?: Params,
  options?: { swr?: SwrConfig },
) => CountHookResult<CountData>

function isPaginatedPayload<Item, Meta extends PaginatedQueryMeta>(
  value: unknown,
): value is PaginatedPayload<Item, Meta> {
  if (typeof value !== 'object' || value === null) return false
  const payload = value as { data?: unknown }
  return payload.data === undefined || Array.isArray(payload.data)
}

function isCountPayload<CountData>(value: unknown): value is CountEnvelopePayload<CountData> {
  if (typeof value !== 'object' || value === null) return false
  const payload = value as { data?: unknown }
  return payload.data === undefined || (typeof payload.data === 'object' && payload.data !== null)
}

function stripPaginationAndOrder<Params extends object>(params: Params): Params {
  return Object.fromEntries(
    Object.entries(params as Record<string, unknown>).filter(
      ([key]) => key !== 'page_number' && key !== 'limit' && key !== 'ordering' && key !== 'order',
    ),
  ) as Params
}

export function createUsePaginatedApi<SwrConfig = Record<string, unknown>>(listConfig?: SwrConfig) {
  return function usePaginatedApi<
    Params extends object,
    Item,
    CountData extends CountResponseShape = CountResponseShape,
    Meta extends PaginatedQueryMeta = PaginatedQueryMeta,
  >(
    useSwrHook: PaginatedListHook<Params, Item, Meta, SwrConfig>,
    initialParams: Params,
    useCountSwrHook?: PaginatedCountHook<Params, CountData, SwrConfig>,
  ) {
    const [params, setParams] = useState<Params>(initialParams)
    const {
      data: response,
      isValidating,
      error,
      mutate: mutateList,
    } = useSwrHook(params, listConfig ? { swr: listConfig } : undefined)

    const rawCountParams = stripPaginationAndOrder(params)
    const serializedCountParams = JSON.stringify(rawCountParams)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const countParams = useMemo(() => rawCountParams, [serializedCountParams])

    const countHookResult = useCountSwrHook?.(countParams, listConfig ? { swr: listConfig } : undefined)

    const payload = response?.status === 200 && isPaginatedPayload<Item, Meta>(response.data) ? response.data : null
    const listData = payload?.data ?? []
    const meta = payload?.meta

    const countPayload =
      countHookResult?.data?.status === 200 && isCountPayload<CountData>(countHookResult.data.data)
        ? countHookResult.data.data
        : null
    const countData = countPayload?.data
    const totalCount = countData?.total

    const fetchItems = useCallback(async (nextParams: Params) => {
      setParams(nextParams)
      return { data: [] as Item[], meta: undefined }
    }, [])

    const mutateCount = countHookResult?.mutate
    const mutate = useCallback(async () => {
      if (mutateCount) {
        await Promise.all([mutateList(), mutateCount()])
        return
      }
      await mutateList()
    }, [mutateList, mutateCount])

    return {
      data: listData,
      meta,
      totalCount,
      countData,
      countLoading: Boolean(useCountSwrHook && !countHookResult?.data && !countHookResult?.error),
      isCountValidating: Boolean(countHookResult?.isValidating),
      rawPayload: payload,
      loading: !response && !error,
      isValidating,
      error,
      params,
      setParams,
      fetchItems,
      mutate,
    }
  }
}
