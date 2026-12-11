import type { CountResponseShape, PaginatedCountHook, PaginatedListHook } from './usePaginatedApi.js';
export interface CrudTableRow {
    id?: number | string;
}
export interface UseCrudTableConfig<Params extends object, Row extends CrudTableRow, CountData extends CountResponseShape, Meta, SwrConfig> {
    initialParams: Params;
    useListHook: PaginatedListHook<Params, Row, Meta, SwrConfig>;
    useCountHook?: PaginatedCountHook<Params, CountData, SwrConfig>;
    deleteItem?: (id: number) => Promise<unknown>;
    onDeleteError: (error: unknown) => void;
    externalFilters?: string;
}
/**
 * Creates a domain-neutral CRUD table controller around generated list/count hooks.
 * Column definitions, modal rendering, labels, and error reporting stay application-specific.
 */
export declare function createUseCrudTable<SwrConfig = Record<string, unknown>>(listConfig?: SwrConfig): <Params extends object, Row extends CrudTableRow, CountData extends CountResponseShape = CountResponseShape, Meta = unknown>({ initialParams, useListHook, useCountHook, deleteItem, onDeleteError, externalFilters, }: UseCrudTableConfig<Params, Row, CountData, Meta, SwrConfig>) => {
    rows: Row[];
    tableData: {
        rows: Row[];
        meta: Meta | undefined;
        totalCount: number | undefined;
        countLoading: boolean;
        callback: (params: import("./useDataTable.js").TableRequestParams) => Promise<{
            data: Row[];
            meta: undefined;
        }>;
        loading: boolean;
        isRevalidating: boolean;
        externalFilters: string | undefined;
    };
    isModalOpen: boolean;
    isDeleteOpen: boolean;
    itemToEdit: Row | null;
    itemToDelete: Row | null;
    setIsModalOpen: import("react").Dispatch<import("react").SetStateAction<boolean>>;
    setIsDeleteOpen: import("react").Dispatch<import("react").SetStateAction<boolean>>;
    closeModal: () => void;
    handleCreate: () => void;
    handleEdit: (row: Row) => void;
    handleDeleteClick: (row: Row) => void;
    handleDeleteConfirm: () => Promise<void>;
    search: string;
    setSearch: import("react").Dispatch<import("react").SetStateAction<string>>;
    latestParams: import("./useDataTable.js").TableRequestParams | null;
    tableCallback: (params: import("./useDataTable.js").TableRequestParams) => Promise<{
        data: Row[];
        meta: undefined;
    }>;
    data: Row[];
    meta: Meta | undefined;
    summary: undefined;
    totalCount: number | undefined;
    countData: CountData | undefined;
    countLoading: boolean;
    isCountValidating: boolean;
    rawPayload: {
        data?: Row[] | undefined;
        meta?: Meta | undefined;
        summary?: undefined;
    } | null;
    loading: boolean;
    isValidating: boolean;
    error: unknown;
    params: Params;
    setParams: import("react").Dispatch<import("react").SetStateAction<Params>>;
    fetchItems: (nextParams: Params) => Promise<{
        data: Row[];
        meta: undefined;
    }>;
    mutate: () => Promise<void>;
};
