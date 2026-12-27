import React from 'react';
export interface ModalFooterActionsProps {
    onCancel: () => void;
    submitFormId?: string;
    onSubmit?: () => void;
    submitting?: boolean;
    cancelText?: string;
    submitText?: string;
    loadingText?: string;
    submitDisabled?: boolean;
    submitVariant?: 'primary' | 'danger';
    className?: string;
}
export declare function ModalFooterActions({ onCancel, submitFormId, onSubmit, submitting, cancelText, submitText, loadingText, submitDisabled, submitVariant, className, }: ModalFooterActionsProps): React.JSX.Element;
export default ModalFooterActions;
