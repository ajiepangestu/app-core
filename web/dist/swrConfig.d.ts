export declare function createSwrConfig(overrides?: {
    shouldRetryOnError?: boolean;
    errorRetryCount?: number;
    errorRetryInterval?: number;
}): {
    swrConfig: {
        revalidateOnFocus: boolean;
        revalidateOnReconnect: boolean;
        dedupingInterval: number;
        shouldRetryOnError: boolean;
        errorRetryCount: number;
        errorRetryInterval: number;
        keepPreviousData: boolean;
    };
    listConfig: {
        dedupingInterval: number;
        revalidateOnFocus: boolean;
        revalidateOnReconnect: boolean;
        shouldRetryOnError: boolean;
        errorRetryCount: number;
        errorRetryInterval: number;
        keepPreviousData: boolean;
    };
    detailConfig: {
        revalidateOnMount: boolean;
        dedupingInterval: number;
        revalidateOnFocus: boolean;
        revalidateOnReconnect: boolean;
        shouldRetryOnError: boolean;
        errorRetryCount: number;
        errorRetryInterval: number;
        keepPreviousData: boolean;
    };
};
