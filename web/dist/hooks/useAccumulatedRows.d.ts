export interface UseAccumulatedRowsOptions<Row> {
    rows: Row[] | undefined;
    currentPage: number;
    serverPage?: number;
    getRowId: (row: Row) => string | number;
}
export interface UseAccumulatedRowsResult<Row> {
    accumulatedRows: Row[];
    lastLoadedPage: number;
    resetAccumulation: () => void;
}
/**
 * Accumulates paginated rows safely across infinite-scroll fetches and SWR cache hits.
 * Synchronizes initial cached rows immediately on mount and guards against duplicate
 * or out-of-order page appends.
 */
export declare function useAccumulatedRows<Row>({ rows, currentPage, serverPage, getRowId, }: UseAccumulatedRowsOptions<Row>): UseAccumulatedRowsResult<Row>;
