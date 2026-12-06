export function createSwrConfig(overrides) {
    const shouldRetryOnError = overrides?.shouldRetryOnError ?? true;
    const errorRetryCount = overrides?.errorRetryCount ?? 3;
    const errorRetryInterval = overrides?.errorRetryInterval ?? 2500;
    const baseConfig = {
        revalidateOnFocus: false,
        revalidateOnReconnect: true,
        dedupingInterval: 2000,
        shouldRetryOnError,
        errorRetryCount,
        errorRetryInterval,
        keepPreviousData: true,
    };
    return {
        swrConfig: baseConfig,
        listConfig: {
            ...baseConfig,
            dedupingInterval: 5000,
        },
        detailConfig: {
            ...baseConfig,
            revalidateOnMount: true,
            dedupingInterval: 2000,
        },
    };
}
