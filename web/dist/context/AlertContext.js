'use client';
import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
const DEFAULT_TOAST_DURATIONS = {
    success: 4000,
    info: 4000,
    warning: 6000,
    error: 8000,
};
const AlertContext = createContext(undefined);
export function AlertProvider({ children, defaultDurations, maxVisibleToasts = 5, exitAnimationMs = 220, }) {
    const [toasts, setToasts] = useState([]);
    const counterRef = useRef(0);
    const durations = useMemo(() => ({ ...DEFAULT_TOAST_DURATIONS, ...defaultDurations }), [defaultDurations]);
    const dismissToast = useCallback((id) => {
        setToasts((prev) => prev.map((toast) => (toast.id === id ? { ...toast, isClosing: true } : toast)));
        window.setTimeout(() => {
            setToasts((prev) => prev.filter((toast) => toast.id !== id));
        }, exitAnimationMs);
    }, [exitAnimationMs]);
    const showAlert = useCallback((newAlert) => {
        counterRef.current += 1;
        const id = `toast-${Date.now()}-${counterRef.current}`;
        const duration = newAlert.duration ?? durations[newAlert.type];
        setToasts((prev) => {
            const next = {
                id,
                type: newAlert.type,
                message: newAlert.message,
                title: newAlert.title,
                href: newAlert.href,
                duration,
                isClosing: false,
            };
            return [...prev.slice(-(maxVisibleToasts - 1)), next];
        });
    }, [durations, maxVisibleToasts]);
    const closeAlert = useCallback(() => {
        setToasts((prev) => {
            const latest = prev[prev.length - 1];
            if (!latest)
                return prev;
            return prev.map((toast) => (toast.id === latest.id ? { ...toast, isClosing: true } : toast));
        });
        window.setTimeout(() => {
            setToasts((prev) => prev.filter((toast) => !toast.isClosing));
        }, exitAnimationMs);
    }, [exitAnimationMs]);
    const latestToast = toasts[toasts.length - 1];
    const alert = latestToast
        ? {
            isOpen: !latestToast.isClosing,
            type: latestToast.type,
            message: latestToast.message,
            title: latestToast.title,
        }
        : {
            isOpen: false,
            type: 'info',
            message: '',
        };
    return (_jsx(AlertContext.Provider, { value: { alert, toasts, showAlert, closeAlert, dismissToast }, children: children }));
}
export function useAlert() {
    const context = useContext(AlertContext);
    if (!context) {
        throw new Error('useAlert must be used within AlertProvider');
    }
    return context;
}
