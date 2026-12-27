'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import Button from './Button.js';
export function ModalFooterActions({ onCancel, submitFormId, onSubmit, submitting = false, cancelText = 'Batal', submitText = 'Simpan', loadingText = 'Menyimpan...', submitDisabled = false, submitVariant = 'primary', className = 'flex justify-end gap-2', }) {
    const isDanger = submitVariant === 'danger';
    const handleClick = () => {
        if (onSubmit) {
            onSubmit();
            return;
        }
        if (submitFormId && typeof document !== 'undefined') {
            const formEl = document.getElementById(submitFormId);
            if (formEl) {
                if (typeof formEl.requestSubmit === 'function') {
                    formEl.requestSubmit();
                }
                else {
                    formEl.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
                }
            }
        }
    };
    return (_jsxs("div", { className: className, children: [_jsx(Button, { type: "button", variant: "outline", size: "xs", onClick: onCancel, disabled: submitting, className: "h-7 text-[10px]", children: cancelText }), _jsx(Button, { type: submitFormId ? 'submit' : 'button', form: submitFormId, onClick: handleClick, variant: submitVariant, size: "xs", disabled: submitting || submitDisabled, className: `h-7 text-[10px] font-bold ${isDanger ? 'bg-error-600 hover:bg-error-700 text-white' : 'bg-brand-600 hover:bg-brand-700 text-white'}`, children: submitting ? loadingText : submitText })] }));
}
export default ModalFooterActions;
