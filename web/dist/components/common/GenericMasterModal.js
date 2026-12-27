'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import Modal from '../ui/Modal.js';
import ModalFooterActions from '../ui/ModalFooterActions.js';
import { useRenderTimeSync } from '../../hooks/useRenderTimeSync.js';
import { focusFirstErrorOrRequiredField } from '../../utils/formFocus.js';
export function createGenericMasterModal({ extractProblemFieldErrors, extractErrorMessage, reportError, renderForm, renderFooter, compact = false, bodyClassName = 'p-4 sm:p-5 flex flex-col gap-3.5', errorClassName = 'rounded-lg bg-error-50 p-2.5 text-xs text-error-600 dark:bg-error-950/20 dark:text-error-400', formId = 'generic-master-modal-form', }) {
    return function GenericMasterModal({ isOpen, onClose, item, titleEntity, initialValues, fields, onSave, onSuccess, }) {
        const [formData, setFormData] = useState(() => initialValues(item));
        const [showErrorMessage, setShowErrorMessage] = useState({});
        const [isSubmitting, setIsSubmitting] = useState(false);
        const [globalError, setGlobalError] = useState(null);
        const isEditMode = !!item;
        useRenderTimeSync({
            dependencies: [isOpen, item],
            isEnabled: isOpen,
            onSync: () => {
                setFormData(initialValues(item));
                setShowErrorMessage({});
                setGlobalError(null);
            },
        });
        const handleSave = async (e) => {
            e.preventDefault();
            setIsSubmitting(true);
            setGlobalError(null);
            try {
                await onSave(formData, isEditMode, item);
                await onSuccess?.();
                onClose();
            }
            catch (err) {
                const fieldErrors = extractProblemFieldErrors(err);
                if (Object.keys(fieldErrors).length > 0) {
                    setShowErrorMessage((prev) => ({ ...prev, ...fieldErrors }));
                    setTimeout(() => focusFirstErrorOrRequiredField(formId), 50);
                }
                else {
                    reportError('save master item', err);
                    setGlobalError(extractErrorMessage(err));
                }
            }
            finally {
                setIsSubmitting(false);
            }
        };
        return (_jsx(Modal, { isOpen: isOpen, onClose: onClose, title: isEditMode ? `Edit ${titleEntity}` : `Tambah ${titleEntity} Baru`, size: "md", compact: compact, footer: renderFooter ? (renderFooter({ onClose, formId, isSubmitting })) : (_jsx(ModalFooterActions, { onCancel: onClose, submitFormId: formId, submitting: isSubmitting })), children: _jsxs("div", { className: bodyClassName, children: [globalError && _jsx("div", { className: errorClassName, children: globalError }), renderForm({
                        formId,
                        formData,
                        setFormData,
                        showErrorMessage,
                        setShowErrorMessage,
                        submitForm: handleSave,
                        cancelForm: onClose,
                        fields,
                    })] }) }));
    };
}
export default createGenericMasterModal;
