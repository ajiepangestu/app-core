'use client';
import { useCallback, useMemo, useState } from 'react';
function isPaginatedPayload(value) {
    if (typeof value !== 'object' || value === null)
        return false;
    const payload = value;
    return payload.data === undefined || Array.isArray(payload.data);
}
function isCountPayload(value) {
    if (typeof value !== 'object' || value === null)
        return false;
    const payload = value;
    return payload.data === undefined || (typeof payload.data === 'object' && payload.data !== null);
}
function stripPaginationAndOrder(params) {
    return Object.fromEntries(Object.entries(params).filter(([key]) => key !== 'page_number' && key !== 'limit' && key !== 'ordering' && key !== 'order'));
}
export function createUsePaginatedApi(listConfig) {
    return function usePaginatedApi(useSwrHook, initialParams, useCountSwrHook) {
        const [params, setParams] = useState(initialParams);
        const { data: response, isValidating, error, mutate: mutateList, } = useSwrHook(params, listConfig ? { swr: listConfig } : undefined);
        const rawCountParams = stripPaginationAndOrder(params);
        const serializedCountParams = JSON.stringify(rawCountParams);
        // eslint-disable-next-line react-hooks/exhaustive-deps
        const countParams = useMemo(() => rawCountParams, [serializedCountParams]);
        const countHookResult = useCountSwrHook?.(countParams, listConfig ? { swr: listConfig } : undefined);
        const payload = response?.status === 200 && isPaginatedPayload(response.data) ? response.data : null;
        const listData = payload?.data ?? [];
        const meta = payload?.meta;
        const summary = payload?.summary;
        const countPayload = countHookResult?.data?.status === 200 && isCountPayload(countHookResult.data.data)
            ? countHookResult.data.data
            : null;
        const countData = countPayload?.data;
        const totalCount = countData?.total;
        const fetchItems = useCallback(async (nextParams) => {
            setParams(nextParams);
            return { data: [], meta: undefined };
        }, []);
        const mutateCount = countHookResult?.mutate;
        const mutate = useCallback(async () => {
            if (mutateCount) {
                await Promise.all([mutateList(), mutateCount()]);
                return;
            }
            await mutateList();
        }, [mutateList, mutateCount]);
        return {
            data: listData,
            meta,
            summary,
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
        };
    };
}
