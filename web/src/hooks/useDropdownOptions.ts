'use client'

import { useMemo } from 'react'
import { getApiData } from '../lib/apiResponse.js'
import { toSelectOptions, type FormOption } from '../utils/dropdown.js'

export interface UseDropdownOptionsResult<TItem = any> {
  options: FormOption[]
  rawData: TItem[]
  isLoading: boolean
  isValidating: boolean
  error: any
  mutate: any
}

export type DropdownOptionInput = {
  id?: number | string
  label?: string
  name?: string
  username?: string
}

/**
 * Universal hook to fetch and transform backend dropdown options into standard FormOption[] ({ value, label }).
 */
export function useDropdownOptions<
  TParams extends object = Record<string, unknown>,
  TItem extends DropdownOptionInput = DropdownOptionInput,
  TOptions = never,
>(
  useDropdownHook: (
    params?: TParams,
    options?: TOptions,
  ) => {
    data?: unknown
    isLoading?: boolean
    isValidating?: boolean
    error?: unknown
    mutate?: unknown
  },
  params?: TParams,
  options?: TOptions,
): UseDropdownOptionsResult<TItem> {
  const result = useDropdownHook(params, options)

  const rawData = useMemo<TItem[]>(() => {
    const res = result.data as { status?: number } | undefined
    if (!res || res.status !== 200) return []
    return (getApiData(res as Parameters<typeof getApiData>[0], 200) as TItem[]) || []
  }, [result.data])

  const optionsList = useMemo<FormOption[]>(() => {
    return toSelectOptions(rawData)
  }, [rawData])

  return {
    options: optionsList,
    rawData,
    isLoading: result.isLoading ?? false,
    isValidating: result.isValidating ?? false,
    error: result.error,
    mutate: result.mutate,
  }
}

export default useDropdownOptions
