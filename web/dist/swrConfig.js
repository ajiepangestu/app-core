/**
 * Centralized SWR configuration shared across applications.
 */
export const swrConfig = {
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
    revalidateIfStale: true,
    dedupingInterval: 2000,
    keepPreviousData: false,
    shouldRetryOnError: false,
    errorRetryCount: 1,
    errorRetryInterval: 3000,
};
/**
 * SWR configuration for list endpoints (tables with pagination).
 */
export const listConfig = {
    ...swrConfig,
    revalidateOnFocus: true,
    revalidateOnMount: true,
    dedupingInterval: 2000,
    keepPreviousData: true,
    refreshInterval: 0,
};
/**
 * SWR configuration for detail endpoints (edit forms).
 */
export const detailConfig = {
    ...swrConfig,
    revalidateOnMount: true,
    dedupingInterval: 2000,
};
