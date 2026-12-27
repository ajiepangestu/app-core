import React from 'react';
export interface DeleteModalProps {
    isOpen: boolean;
    closeModal: (() => void) | React.Dispatch<React.SetStateAction<boolean>>;
    onDelete: () => void;
    message?: React.ReactNode;
    title?: string;
    confirmText?: string;
    cancelText?: string;
    loading?: boolean;
    renderInPortal?: (content: React.ReactNode) => React.ReactNode;
}
export declare function DeleteModal({ isOpen, closeModal, onDelete, message, title, confirmText, cancelText, loading, renderInPortal, }: DeleteModalProps): React.JSX.Element;
export default DeleteModal;
