import React from 'react';
export interface ConfirmDialogProps {
    isOpen: boolean;
    title?: string;
    description?: React.ReactNode;
    confirmText?: string;
    cancelText?: string;
    loadingText?: string;
    onConfirm: () => void;
    onCancel: () => void;
    loading?: boolean;
    icon?: React.ReactNode;
    confirmVariant?: 'danger' | 'primary';
    renderInPortal?: (content: React.ReactNode) => React.ReactNode;
}
export declare function ConfirmDialog({ isOpen, title, description, confirmText, cancelText, loadingText, onConfirm, onCancel, loading, icon, confirmVariant, renderInPortal, }: ConfirmDialogProps): React.JSX.Element;
export default ConfirmDialog;
