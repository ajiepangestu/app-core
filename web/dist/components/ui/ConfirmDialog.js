'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import Button from './Button.js';
import { Modal } from './Modal.js';
function DefaultWarningIcon() {
    return (_jsxs("svg", { className: "h-5 w-5 text-warning-500", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [_jsx("path", { d: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" }), _jsx("path", { d: "M12 9v4" }), _jsx("path", { d: "M12 17h.01" })] }));
}
export function ConfirmDialog({ isOpen, title = 'Konfirmasi', description = 'Apakah Anda yakin ingin melanjutkan aksi ini?', confirmText = 'Ya, lanjutkan', cancelText = 'Batal', loadingText = 'Memproses...', onConfirm, onCancel, loading = false, icon, confirmVariant = 'danger', renderInPortal, }) {
    return (_jsx(Modal, { isOpen: isOpen, onClose: onCancel, closeable: !loading, title: title, headerIcon: icon ?? _jsx(DefaultWarningIcon, {}), compact: true, size: "sm", zIndex: 120000, renderInPortal: renderInPortal, footer: _jsxs("div", { className: "flex justify-end gap-2", children: [_jsx(Button, { type: "button", size: "sm", variant: "outline", onClick: onCancel, disabled: loading, children: cancelText }), _jsx(Button, { type: "button", size: "sm", variant: confirmVariant, onClick: onConfirm, disabled: loading, className: "font-semibold", children: loading ? loadingText : confirmText })] }), children: _jsx("div", { className: "p-4 sm:p-5 text-xs text-gray-700 dark:text-gray-300", children: typeof description === 'string' ? _jsx("p", { children: description }) : _jsx("div", { children: description }) }) }));
}
export default ConfirmDialog;
