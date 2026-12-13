'use client';
import { useCallback, useState } from 'react';
import { createUsePaginatedApi, } from './usePaginatedApi.js';
const identityParams = (params) => params;
/** Copies DataTable pagination/search params and merges domain-specific filters. */
export function mergeTableParams(params, filters) {
    const merged = {
        limit: params.limit,
        page_number: params.page_number,
    };
    if (params.ordering !== undefined)
        merged.ordering = params.ordering;
    if (params.search !== undefined)
        merged.search = params.search;
    if (filters)
        Object.assign(merged, filters);
    return merged;
}
/**
 * Creates a domain-neutral table controller around generated list/count hooks.
 * It owns table search state, the DataTable callback, and the props DataTable needs.
 */
export function createUseDataTable(listConfig) {
    const usePaginatedApi = createUsePaginatedApi(listConfig);
    return function useDataTable({ initialParams, useListHook, useCountHook, mapParams = (identityParams), externalFilters, initialSearch, }) {
        const paginated = usePaginatedApi(useListHook, initialParams, useCountHook);
        const [search, setSearch] = useState(initialSearch ?? '');
        const [latestParams, setLatestParams] = useState(null);
        const { fetchItems } = paginated;
        const tableCallback = useCallback((params) => {
            setLatestParams(params);
            if (params.search !== undefined)
                setSearch(params.search);
            return fetchItems(mapParams(params));
        }, [fetchItems, mapParams]);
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
        };
    };
}
