'use client';
import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
const DEFAULT_CONFIG = {
    show: false,
    isSubmitting: false,
    submitLabel: 'Kirim',
    isFormValid: true,
    showSaveOnly: false,
    saveOnlyLabel: 'Simpan Data',
};
function isSameFooterConfig(a, b) {
    return (a.show === b.show &&
        a.isSubmitting === b.isSubmitting &&
        a.submitLabel === b.submitLabel &&
        a.isFormValid === b.isFormValid &&
        Boolean(a.showSaveOnly) === Boolean(b.showSaveOnly) &&
        (a.saveOnlyLabel ?? '') === (b.saveOnlyLabel ?? '') &&
        Boolean(a.hideSubmit) === Boolean(b.hideSubmit));
}
const FormFooterContext = createContext({
    config: DEFAULT_CONFIG,
    updateFooter: () => { },
    clearFooter: () => { },
    submit: () => { },
    cancel: () => { },
    saveOnly: () => { },
});
export function FormFooterProvider({ children }) {
    const [config, setConfig] = useState(DEFAULT_CONFIG);
    const submitRef = useRef(() => { });
    const cancelRef = useRef(() => { });
    const saveOnlyRef = useRef(() => { });
    const updateFooter = useCallback((newConfig, onSubmit, onCancel, onSaveOnly) => {
        submitRef.current = onSubmit;
        cancelRef.current = onCancel;
        saveOnlyRef.current = onSaveOnly || (() => { });
        setConfig((prev) => (isSameFooterConfig(prev, newConfig) ? prev : newConfig));
    }, []);
    const clearFooter = useCallback(() => {
        setConfig((prev) => (isSameFooterConfig(prev, DEFAULT_CONFIG) ? prev : DEFAULT_CONFIG));
    }, []);
    const submit = useCallback(() => submitRef.current(), []);
    const cancel = useCallback(() => cancelRef.current(), []);
    const saveOnly = useCallback(() => saveOnlyRef.current(), []);
    const contextValue = useMemo(() => ({ config, updateFooter, clearFooter, submit, cancel, saveOnly }), [config, updateFooter, clearFooter, submit, cancel, saveOnly]);
    return _jsx(FormFooterContext.Provider, { value: contextValue, children: children });
}
export function useFormFooter() {
    return useContext(FormFooterContext);
}
