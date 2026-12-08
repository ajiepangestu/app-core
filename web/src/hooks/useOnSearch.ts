import { debounce } from '../utils/debounce.js'
import type { ReactNode } from 'react'
import { useEffect, useMemo } from 'react'

export type SearchOptionValue = string | number

export type SearchOption<Value extends SearchOptionValue = number, Item = unknown> = {
  value: Value
  label: ReactNode
  code?: string
  item?: Item
}

type SearchParams = {
  page_number?: number
  limit?: number
  search?: string
}

type ListService<Item, Params extends SearchParams> = (
  params: Params,
  useLoading?: boolean,
) => Promise<{ data: Item[] }>

type ParamsGetter<Params extends SearchParams> = () => Partial<Params>

export function createOnSearch<Item, Params extends SearchParams, Value extends SearchOptionValue>(
  getListService: ListService<Item, Params>,
  getLabel: (item: Item) => ReactNode,
  getValue: (item: Item) => Value,
  getParams: ParamsGetter<Params>,
) {
  return (search: string, callback: (options: SearchOption<Value, Item>[]) => void) => {
    const params = {
      page_number: 1,
      limit: 30,
      ...(search ? { search } : {}),
      ...getParams(),
    } as Params

    getListService(params, false)
      .then((response) => {
        callback(
          response.data.map((item) => ({
            value: getValue(item),
            label: getLabel(item),
            code: typeof (item as { code?: unknown })?.code === 'string' ? (item as { code: string }).code : undefined,
            item,
          })),
        )
      })
      .catch(() => callback([]))
  }
}

/**
 * Builds a react-select async loader for a paginated list endpoint.
 * The returned debounced loader is cancelled when its dependencies change or
 * when the component unmounts, preventing stale callbacks after navigation.
 */
export function useOnSearch<Item, Params extends SearchParams, Value extends SearchOptionValue>(
  getListService: ListService<Item, Params>,
  getLabel: (item: Item) => ReactNode,
  getValue: (item: Item) => Value,
  useDebounce = true,
  getParams: ParamsGetter<Params> = () => ({}),
) {
  const searchState = useMemo(() => {
    const search = createOnSearch(getListService, getLabel, getValue, getParams)
    if (!useDebounce) return { loader: search, cancel: () => undefined }

    const debouncedLoader = debounce(search, 300)
    const wrapper = (inputValue: string, callback: (options: SearchOption<Value>[]) => void) => {
      if (!inputValue) {
        debouncedLoader.cancel()
        search(inputValue, callback)
      } else {
        debouncedLoader(inputValue, callback)
      }
    }
    return { loader: wrapper, cancel: () => debouncedLoader.cancel() }
  }, [getLabel, getListService, getParams, getValue, useDebounce])

  useEffect(() => () => searchState.cancel(), [searchState])

  return searchState.loader
}
