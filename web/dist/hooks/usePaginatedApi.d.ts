export interface PaginatedQueryMeta {
    page?: number;
    limit?: number;
    total?: number;
    total_pages?: number;
    [key: string]: unknown;
}
export interface CountResponseShape {
    total?: number;
    [key: string]: unknown;
}
type PaginatedPayload<Item, Meta extends PaginatedQueryMeta> = {
    data?: Item[];
    meta?: Meta;
};
type ListResponse<Item, Meta extends PaginatedQueryMeta> = {
    status: 200;
    data: PaginatedPayload<Item, Meta>;
} | {
    status: number;
    data: unknown;
};
type ListHookResult<Item, Meta extends PaginatedQueryMeta> = {
    data?: ListResponse<Item, Meta>;
    isValidating: boolean;
    error?: unknown;
    mutate: () => Promise<unknown>;
};
export type PaginatedListHook<Params extends object, Item, Meta extends PaginatedQueryMeta, SwrConfig> = (params?: Params, options?: {
    swr?: SwrConfig;
}) => ListHookResult<Item, Meta>;
type CountEnvelopePayload<CountData> = {
    data?: CountData;
};
type CountApiResponse<CountData> = {
    status: 200;
    data: CountEnvelopePayload<CountData>;
} | {
    status: number;
    data: unknown;
};
type CountHookResult<CountData> = {
    data?: CountApiResponse<CountData>;
    isValidating: boolean;
    error?: unknown;
    mutate: () => Promise<unknown>;
};
export type PaginatedCountHook<Params extends object, CountData, SwrConfig> = (params?: Params, options?: {
    swr?: SwrConfig;
}) => CountHookResult<CountData>;
export declare function createUsePaginatedApi<SwrConfig = Record<string, unknown>>(listConfig?: SwrConfig): <Params extends object, Item, CountData extends CountResponseShape = CountResponseShape, Meta extends PaginatedQueryMeta = PaginatedQueryMeta>(useSwrHook: PaginatedListHook<Params, Item, Meta, SwrConfig>, initialParams: Params, useCountSwrHook?: PaginatedCountHook<Params, CountData, SwrConfig>) => {
    data: Item[];
    meta: Meta | undefined;
    totalCount: number | undefined;
    countData: CountData | undefined;
    countLoading: boolean;
    isCountValidating: boolean;
    rawPayload: PaginatedPayload<Item, Meta> | null;
    loading: boolean;
    isValidating: boolean;
    error: unknown;
    params: Params;
    setParams: import("react").Dispatch<import("react").SetStateAction<Params>>;
    fetchItems: (nextParams: Params) => Promise<{
        data: Item[];
        meta: undefined;
    }>;
    mutate: () => Promise<void>;
};
export {};
