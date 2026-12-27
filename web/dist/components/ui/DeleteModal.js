'use client';
import { jsx as _jsx } from "react/jsx-runtime";
import { ConfirmDialog } from './ConfirmDialog.js';
export function DeleteModal({ isOpen, closeModal, onDelete, message, title = 'Hapus', confirmText = 'Hapus', cancelText = 'Batal', loading = false, renderInPortal, }) {
    const handleClose = () => {
        if (closeModal.length === 1) {
            ;
            closeModal(false);
        }
        else {
            ;
            closeModal();
        }
    };
    return (_jsx(ConfirmDialog, { isOpen: isOpen, title: title, description: message || 'Apakah Anda yakin ingin menghapus item ini?', confirmText: confirmText, cancelText: cancelText, loading: loading, onConfirm: onDelete, onCancel: handleClose, renderInPortal: renderInPortal }));
}
export default DeleteModal;
