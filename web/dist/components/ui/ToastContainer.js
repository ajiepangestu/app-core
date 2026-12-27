'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { useAlert } from '../../context/AlertContext.js';
function SuccessIcon() {
    return (_jsxs("svg", { className: "h-4.5 w-4.5", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [_jsx("circle", { cx: "12", cy: "12", r: "10" }), _jsx("path", { d: "m9 12 2 2 4-4" })] }));
}
function ErrorIcon() {
    return (_jsxs("svg", { className: "h-4.5 w-4.5", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [_jsx("circle", { cx: "12", cy: "12", r: "10" }), _jsx("path", { d: "m15 9-6 6" }), _jsx("path", { d: "m9 9 6 6" })] }));
}
function WarningIcon() {
    return (_jsxs("svg", { className: "h-4.5 w-4.5", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [_jsx("circle", { cx: "12", cy: "12", r: "10" }), _jsx("line", { x1: "12", y1: "8", x2: "12", y2: "12" }), _jsx("line", { x1: "12", y1: "16", x2: "12.01", y2: "16" })] }));
}
function InfoIcon() {
    return (_jsxs("svg", { className: "h-4.5 w-4.5", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [_jsx("circle", { cx: "12", cy: "12", r: "10" }), _jsx("path", { d: "M12 16v-4" }), _jsx("path", { d: "M12 8h.01" })] }));
}
function ArrowUpRightIcon({ className }) {
    return (_jsxs("svg", { className: className, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [_jsx("path", { d: "M7 7h10v10" }), _jsx("path", { d: "M7 17 17 7" })] }));
}
function CloseIcon() {
    return (_jsxs("svg", { className: "h-3.5 w-3.5", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [_jsx("path", { d: "M18 6 6 18" }), _jsx("path", { d: "m6 6 12 12" })] }));
}
function getToastStyles(labels) {
    return {
        success: {
            containerClass: 'border-success-200/90 bg-white/95 dark:border-success-500/30 dark:bg-gray-900/95',
            iconWrapperClass: 'bg-success-50 text-success-600 ring-1 ring-success-200/70 dark:bg-success-500/15 dark:text-success-400 dark:ring-success-500/25',
            iconAnimationClass: 'animate-toast-icon-pop',
            titleClass: 'text-success-800 dark:text-success-300',
            progressClass: 'bg-success-500',
            icon: _jsx(SuccessIcon, {}),
            defaultTitle: labels?.success ?? 'Berhasil',
        },
        error: {
            containerClass: 'border-error-300 bg-error-50/95 dark:border-error-500/40 dark:bg-gray-900/95',
            iconWrapperClass: 'bg-error-100 text-error-600 ring-1 ring-error-300/80 dark:bg-error-500/20 dark:text-error-400 dark:ring-error-500/30',
            iconAnimationClass: 'animate-toast-icon-shake',
            titleClass: 'text-error-800 dark:text-error-300',
            progressClass: 'bg-error-500',
            icon: _jsx(ErrorIcon, {}),
            defaultTitle: labels?.error ?? 'Terjadi Kesalahan',
        },
        warning: {
            containerClass: 'border-warning-200/90 bg-white/95 dark:border-warning-500/30 dark:bg-gray-900/95',
            iconWrapperClass: 'bg-warning-50 text-warning-600 ring-1 ring-warning-200/70 dark:bg-warning-500/15 dark:text-warning-400 dark:ring-warning-500/25',
            iconAnimationClass: 'animate-toast-icon-pop',
            titleClass: 'text-warning-800 dark:text-warning-300',
            progressClass: 'bg-warning-500',
            icon: _jsx(WarningIcon, {}),
            defaultTitle: labels?.warning ?? 'Peringatan',
        },
        info: {
            containerClass: 'border-brand-200/90 bg-white/95 dark:border-brand-500/30 dark:bg-gray-900/95',
            iconWrapperClass: 'bg-brand-50 text-brand-600 ring-1 ring-brand-200/70 dark:bg-brand-500/15 dark:text-brand-400 dark:ring-brand-500/25',
            iconAnimationClass: 'animate-toast-icon-pop',
            titleClass: 'text-brand-800 dark:text-brand-300',
            progressClass: 'bg-brand-500',
            icon: _jsx(InfoIcon, {}),
            defaultTitle: labels?.info ?? 'Informasi',
        },
    };
}
function ToastCard({ toast, onDismiss, onNavigate, styles, dismissAriaLabel }) {
    const [isPaused, setIsPaused] = useState(false);
    const remainingRef = useRef(toast.duration);
    const startedAtRef = useRef(0);
    const style = styles[toast.type];
    useEffect(() => {
        if (toast.isClosing || isPaused)
            return;
        startedAtRef.current = Date.now();
        const timer = window.setTimeout(() => {
            onDismiss(toast.id);
        }, remainingRef.current);
        return () => {
            window.clearTimeout(timer);
            const elapsed = Date.now() - startedAtRef.current;
            remainingRef.current = Math.max(0, remainingRef.current - elapsed);
        };
    }, [toast.id, toast.isClosing, isPaused, onDismiss]);
    const handleCardClick = () => {
        if (!toast.href)
            return;
        onDismiss(toast.id);
        if (onNavigate) {
            onNavigate(toast.href);
        }
        else if (typeof window !== 'undefined') {
            window.location.assign(toast.href);
        }
    };
    return (_jsxs("div", { role: "alert", "aria-live": toast.type === 'error' ? 'assertive' : 'polite', "data-toast-type": toast.type, onClick: handleCardClick, onMouseEnter: () => setIsPaused(true), onMouseLeave: () => setIsPaused(false), onTouchStart: () => setIsPaused(true), onTouchEnd: () => setIsPaused(false), onTouchCancel: () => setIsPaused(false), className: `pointer-events-auto relative w-full overflow-hidden rounded-xl border shadow-lg backdrop-blur-md transition-all duration-200 ${toast.href ? 'cursor-pointer hover:brightness-[0.98] dark:hover:brightness-110' : ''} ${style.containerClass} ${toast.isClosing ? 'animate-toast-exit' : 'animate-toast-enter'}`, children: [_jsxs("div", { className: "flex items-start gap-3 px-3.5 py-3", children: [_jsx("div", { className: `mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${style.iconWrapperClass} ${style.iconAnimationClass}`, children: style.icon }), _jsxs("div", { className: "min-w-0 flex-1", children: [_jsxs("div", { className: "flex items-center gap-1", children: [_jsx("p", { className: `text-xs font-semibold leading-4 ${style.titleClass}`, children: toast.title || style.defaultTitle }), toast.href && _jsx(ArrowUpRightIcon, { className: `h-3.5 w-3.5 shrink-0 ${style.titleClass}` })] }), _jsx("p", { className: "mt-0.5 whitespace-pre-wrap break-words text-xs leading-4.5 text-gray-600 dark:text-gray-300", children: toast.message })] }), _jsx("button", { type: "button", onClick: (e) => {
                            e.stopPropagation();
                            onDismiss(toast.id);
                        }, "aria-label": dismissAriaLabel, className: "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:text-gray-500 dark:hover:bg-gray-800 dark:hover:text-gray-300", children: _jsx(CloseIcon, {}) })] }), _jsx("div", { className: "h-0.5 w-full bg-gray-100 dark:bg-gray-800/80", children: _jsx("div", { className: `animate-toast-progress h-full w-full ${style.progressClass}`, style: {
                        animationDuration: `${toast.duration}ms`,
                        animationPlayState: isPaused || toast.isClosing ? 'paused' : 'running',
                    } }) })] }));
}
export function ToastContainer({ labels, onNavigate } = {}) {
    const { toasts, dismissToast } = useAlert();
    if (toasts.length === 0)
        return null;
    const styles = getToastStyles(labels);
    const dismissAriaLabel = labels?.dismissAriaLabel ?? 'Tutup notifikasi';
    return (_jsx("div", { "aria-label": labels?.regionAriaLabel ?? 'Notifikasi', className: "pointer-events-none fixed inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-[100000] flex flex-col gap-2 sm:inset-x-auto sm:top-4 sm:right-4 sm:w-[380px]", children: toasts.map((toast) => (_jsx(ToastCard, { toast: toast, onDismiss: dismissToast, onNavigate: onNavigate, styles: styles, dismissAriaLabel: dismissAriaLabel }, toast.id))) }));
}
export default ToastContainer;
