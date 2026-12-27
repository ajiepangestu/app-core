'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React from 'react';
export class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }
    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }
    componentDidCatch(error, info) {
        this.props.onError?.(error, info);
        console.error('[ErrorBoundary]', error, info);
    }
    render() {
        if (this.state.hasError) {
            if (this.props.fallback)
                return this.props.fallback;
            const { title = 'Terjadi kesalahan', description = 'Komponen ini mengalami error yang tidak terduga.', retryLabel = 'Coba Lagi', className, } = this.props;
            return (_jsxs("div", { className: className ?? 'flex flex-col items-center justify-center min-h-[300px] p-8 text-center', children: [_jsx("div", { className: "w-16 h-16 mb-4 rounded-full bg-error-50 dark:bg-error-900/20 flex items-center justify-center", children: _jsx("svg", { className: "w-8 h-8 text-error-500", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor", children: _jsx("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.538-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" }) }) }), _jsx("h2", { className: "text-lg font-semibold text-gray-900 dark:text-white mb-2", children: title }), _jsx("p", { className: "text-sm text-gray-500 dark:text-gray-400 mb-4 max-w-sm", children: this.state.error?.message || description }), _jsx("button", { onClick: () => this.setState({ hasError: false, error: null }), className: "px-4 py-2 text-sm font-medium text-white bg-brand-500 rounded-lg hover:bg-brand-600 transition-colors", children: retryLabel })] }));
        }
        return this.props.children;
    }
}
export function withErrorBoundary(Component, options) {
    return function WrappedWithErrorBoundary(props) {
        return (_jsx(ErrorBoundary, { ...options, children: _jsx(Component, { ...props }) }));
    };
}
