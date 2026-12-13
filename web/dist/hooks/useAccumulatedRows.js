'use client';
import { useCallback, useState } from 'react';
import { useRenderTimeSync } from './useRenderTimeSync.js';
/**
 * Accumulates paginated rows safely across infinite-scroll fetches and SWR cache hits.
 * Synchronizes initial cached rows immediately on mount and guards against duplicate
 * or out-of-order page appends.
 */
export function useAccumulatedRows({ rows, currentPage, serverPage, getRowId, }) {
    const [accumulatedRows, setAccumulatedRows] = useState(() => rows || []);
    const [lastLoadedPage, setLastLoadedPage] = useState(() => rows && rows.length > 0 ? (serverPage ?? currentPage) : 0);
    useRenderTimeSync({
        dependencies: [rows],
        onSync: () => {
            if (!rows || (rows.length === 0 && serverPage === undefined))
                return;
            const batchPage = serverPage ?? currentPage;
            if (batchPage === 1 || batchPage === lastLoadedPage || lastLoadedPage === 0) {
                setLastLoadedPage(batchPage);
                setAccumulatedRows(rows);
                return;
            }
            setLastLoadedPage(batchPage);
            setAccumulatedRows((prev) => {
                const existingIds = new Set(prev.map(getRowId));
                const newRows = rows.filter((row) => !existingIds.has(getRowId(row)));
                return newRows.length === 0 ? prev : [...prev, ...newRows];
            });
        },
    });
    const resetAccumulation = useCallback(() => {
        setLastLoadedPage(0);
    }, []);
    return { accumulatedRows, lastLoadedPage, resetAccumulation };
}
