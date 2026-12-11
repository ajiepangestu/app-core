'use client';
import { useCallback, useState } from 'react';
import { createUsePaginatedApi, } from './usePaginatedApi.js';
/**
 * Creates a domain-neutral CRUD table controller around generated list/count hooks.
 * Column definitions, modal rendering, labels, and error reporting stay application-specific.
 */
export function createUseCrudTable(listConfig) {
    const usePaginatedApi = createUsePaginatedApi(listConfig);
    return function useCrudTable({ initialParams, useListHook, useCountHook, deleteItem, onDeleteError, externalFilters, }) {
        const paginated = usePaginatedApi(useListHook, initialParams, useCountHook);
        const [isModalOpen, setIsModalOpen] = useState(false);
        const [isDeleteOpen, setIsDeleteOpen] = useState(false);
        const [itemToEdit, setItemToEdit] = useState(null);
        const [itemToDelete, setItemToDelete] = useState(null);
        const handleCreate = useCallback(() => {
            setItemToEdit(null);
            setIsModalOpen(true);
        }, []);
        const handleEdit = useCallback((row) => {
            setItemToEdit(row);
            setIsModalOpen(true);
        }, []);
        const handleDeleteClick = useCallback((row) => {
            setItemToDelete(row);
            setIsDeleteOpen(true);
        }, []);
        const handleDeleteConfirm = useCallback(async () => {
            if (!itemToDelete || itemToDelete.id === undefined || !deleteItem)
                return;
            try {
                await deleteItem(Number(itemToDelete.id));
                await paginated.mutate();
            }
            catch (error) {
                onDeleteError(error);
            }
            finally {
                setIsDeleteOpen(false);
                setItemToDelete(null);
            }
        }, [itemToDelete, deleteItem, onDeleteError, paginated.mutate]);
        const closeModal = useCallback(() => setIsModalOpen(false), []);
        return {
            ...paginated,
            rows: paginated.data,
            tableData: {
                rows: paginated.data,
                meta: paginated.meta,
                totalCount: paginated.totalCount,
                countLoading: paginated.countLoading,
                callback: paginated.setParams,
                loading: paginated.loading,
                isRevalidating: paginated.isValidating,
                externalFilters,
            },
            isModalOpen,
            isDeleteOpen,
            itemToEdit,
            itemToDelete,
            setIsModalOpen,
            setIsDeleteOpen,
            closeModal,
            handleCreate,
            handleEdit,
            handleDeleteClick,
            handleDeleteConfirm,
        };
    };
}
