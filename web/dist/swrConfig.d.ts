/**
 * Centralized SWR configuration shared across applications.
 */
export declare const swrConfig: {
    revalidateOnFocus: boolean;
    revalidateOnReconnect: boolean;
    revalidateIfStale: boolean;
    dedupingInterval: number;
    keepPreviousData: boolean;
    shouldRetryOnError: boolean;
    errorRetryCount: number;
    errorRetryInterval: number;
};
/**
 * SWR configuration for list endpoints (tables with pagination).
 */
export declare const listConfig: {
    revalidateOnFocus: boolean;
    revalidateOnMount: boolean;
    dedupingInterval: number;
    keepPreviousData: boolean;
    refreshInterval: number;
    revalidateOnReconnect: boolean;
    revalidateIfStale: boolean;
    shouldRetryOnError: boolean;
    errorRetryCount: number;
    errorRetryInterval: number;
};
/**
 * SWR configuration for detail endpoints (edit forms).
 */
export declare const detailConfig: {
    revalidateOnMount: boolean;
    dedupingInterval: number;
    revalidateOnFocus: boolean;
    revalidateOnReconnect: boolean;
    revalidateIfStale: boolean;
    keepPreviousData: boolean;
    shouldRetryOnError: boolean;
    errorRetryCount: number;
    errorRetryInterval: number;
};
/**
 * Custom focus event initializer for SWR that listens to both window `focus`
 * and `document.visibilitychange` (fixing Android Chrome/PWA revalidation).
 */
export declare function createSwrFocusInitializer(debounceMs?: number): (callback: () => void) => () => void;
