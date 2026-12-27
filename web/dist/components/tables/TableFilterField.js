'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { cn } from '../ui/cn.js';
export function TableFilterField({ label, children, className = '' }) {
    return (_jsxs("div", { className: cn('flex flex-col gap-1.5', className), children: [_jsx("label", { className: "text-xs font-semibold text-gray-700 dark:text-gray-300 select-none", children: label }), children] }));
}
export default TableFilterField;
