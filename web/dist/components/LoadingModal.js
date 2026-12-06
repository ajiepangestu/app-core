'use client';
import { jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useLoading } from '../context/LoadingContext.js';
import { LoadingOverlay } from './LoadingOverlay.js';
export function LoadingModal({ message, className, overlay }) {
    const { isLoading } = useLoading();
    if (!isLoading)
        return null;
    return _jsx(_Fragment, { children: overlay ?? _jsx(LoadingOverlay, { message: message, className: className }) });
}
export default LoadingModal;
