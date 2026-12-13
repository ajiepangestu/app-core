'use client';
import { useCallback, useState } from 'react';
import { useAsyncAction } from './useAsyncAction.js';
/**
 * Serializes client-side file downloads and exposes the active row key for
 * per-row spinners. The actual blob saving stays in `utils/download`.
 */
export function useFileDownload(options = {}) {
    const [activeKey, setActiveKey] = useState(null);
    const { isPending, run } = useAsyncAction(async (task, key) => {
        setActiveKey(key);
        try {
            await task();
        }
        finally {
            setActiveKey(null);
        }
    }, options);
    const download = useCallback(async (task, key) => {
        await run(task, key ?? null);
    }, [run]);
    return { isDownloading: isPending, activeKey, download };
}
