'use client';
import { useEffect, useState } from 'react';
export function useTableInitialLoad(storageKey, data, loading) {
    const [hasInitiallyLoaded, setHasInitiallyLoaded] = useState(false);
    useEffect(() => {
        if (data.length >= 0 && !loading) {
            setHasInitiallyLoaded(true);
            if (typeof window !== 'undefined') {
                sessionStorage.setItem(storageKey, 'true');
            }
        }
    }, [loading, data, storageKey]);
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const hasData = sessionStorage.getItem(storageKey) === 'true';
            if (hasData) {
                setHasInitiallyLoaded(true);
            }
        }
    }, [storageKey]);
    return hasInitiallyLoaded;
}
