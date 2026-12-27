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
/**
 * Custom focus event initializer for SWR that listens to both window `focus`
 * and `document.visibilitychange` (fixing Android Chrome/PWA revalidation).
 */
export function createSwrFocusInitializer(debounceMs = 1500) {
    return function initFocus(callback) {
        if (typeof window === 'undefined' || typeof document === 'undefined') {
            return () => { };
        }
        let isFocused = document.visibilityState === 'visible';
        let lastTriggerTime = 0;
        const trigger = () => {
            const now = Date.now();
            if (now - lastTriggerTime < debounceMs)
                return;
            lastTriggerTime = now;
            callback();
        };
        const onFocus = () => {
            if (!isFocused) {
                isFocused = true;
                trigger();
            }
        };
        const onBlur = () => {
            isFocused = false;
        };
        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                onFocus();
            }
            else {
                onBlur();
            }
        };
        window.addEventListener('focus', onFocus);
        window.addEventListener('blur', onBlur);
        document.addEventListener('visibilitychange', onVisibilityChange);
        return () => {
            window.removeEventListener('focus', onFocus);
            window.removeEventListener('blur', onBlur);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    };
}
