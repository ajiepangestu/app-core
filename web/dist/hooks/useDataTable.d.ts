import { type CountResponseShape, type PaginatedCountHook, type PaginatedListHook } from './usePaginatedApi.js';
export interface TableRequestParams {
    limit: number;
    page_number: number;
    ordering?: string;
    search?: string;
    [key: string]: unknown;
}
export interface UseDataTableConfig<Params extends object, Row, CountData extends CountResponseShape, Meta, SwrConfig> {
    initialParams: Params;
    useListHook: PaginatedListHook<Params, Row, Meta, SwrConfig>;
    useCountHook?: PaginatedCountHook<Params, CountData, SwrConfig>;
    /** Maps DataTable params plus the current domain filters into API params. */
    mapParams?: (params: TableRequestParams) => Params;
    externalFilters?: string;
    initialSearch?: string;
}
/** Copies DataTable pagination/search params and merges domain-specific filters. */
export declare function mergeTableParams<Params extends object>(params: TableRequestParams, filters?: Partial<Params>): Params;
/**
 * Creates a domain-neutral table controller around generated list/count hooks.
 * It owns table search state, the DataTable callback, and the props DataTable needs.
 */
export declare function createUseDataTable<SwrConfig = Record<string, unknown>>(listConfig?: SwrConfig): <Params extends object, Row, CountData extends CountResponseShape = CountResponseShape, Meta = unknown>({ initialParams, useListHook, useCountHook, mapParams, externalFilters, initialSearch, }: UseDataTableConfig<Params, Row, CountData, Meta, SwrConfig>) => {
    search: string;
    setSearch: import("react").Dispatch<import("react").SetStateAction<string>>;
    latestParams: TableRequestParams | null;
    tableCallback: (params: TableRequestParams) => Promise<{
        data: Row[];
        meta: undefined;
    }>;
    tableData: {
        rows: Row[];
        meta: Meta | undefined;
        totalCount: number | undefined;
        countLoading: boolean;
        callback: (params: TableRequestParams) => Promise<{
            data: Row[];
            meta: undefined;
        }>;
        loading: boolean;
        isRevalidating: boolean;
        externalFilters: string | undefined;
    };
    data: Row[];
    meta: Meta | undefined;
    summary: undefined;
    totalCount: number | undefined;
    countData: CountData | undefined;
    countLoading: boolean;
    isCountValidating: boolean;
    rawPayload: {
        data?: Row[] | undefined;
        meta?: Meta | undefined;
        summary?: undefined;
    } | null;
    loading: boolean;
    isValidating: boolean;
    error: unknown;
    params: Params;
    setParams: import("react").Dispatch<import("react").SetStateAction<Params>>;
    fetchItems: (nextParams: Params) => Promise<{
        data: Row[];
        meta: undefined;
    }>;
    mutate: () => Promise<void>;
};
