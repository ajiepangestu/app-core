import React from 'react';
export type FormFooterConfig = {
    show: boolean;
    isSubmitting: boolean;
    submitLabel: string;
    isFormValid: boolean;
    showSaveOnly?: boolean;
    saveOnlyLabel?: string;
    hideSubmit?: boolean;
};
type FormFooterContextType = {
    config: FormFooterConfig;
    updateFooter: (config: FormFooterConfig, onSubmit: () => void, onCancel: () => void, onSaveOnly?: () => void) => void;
    clearFooter: () => void;
    submit: () => void;
    cancel: () => void;
    saveOnly: () => void;
};
export declare function FormFooterProvider({ children }: {
    children: React.ReactNode;
}): React.JSX.Element;
export declare function useFormFooter(): FormFooterContextType;
export {};
