'use client';
import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useContext, useState } from 'react';
const LoadingContext = createContext(undefined);
export function LoadingProvider({ children }) {
    const [isLoading, setIsLoading] = useState(false);
    const showLoading = () => setIsLoading(true);
    const closeLoading = () => setIsLoading(false);
    return _jsx(LoadingContext.Provider, { value: { isLoading, showLoading, closeLoading }, children: children });
}
export function useLoading() {
    const context = useContext(LoadingContext);
    if (!context) {
        throw new Error('useLoading must be used within LoadingProvider');
    }
    return context;
}
