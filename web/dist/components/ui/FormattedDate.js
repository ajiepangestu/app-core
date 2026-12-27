'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { parseDateShortParts } from '../../utils/date.js';
import { cn } from './cn.js';
/**
 * Renders a short Indonesian date (e.g. "1 Des 2026", "29 Agu 2029") with fixed-width
 * day, month, and year columns so dates align vertically across table rows.
 */
export function FormattedDate({ date, className }) {
    const parts = parseDateShortParts(date);
    if (!parts) {
        return _jsx("span", { className: className, children: "-" });
    }
    return (_jsxs("span", { className: cn('inline-grid grid-cols-[2ch_1.9em_4ch] items-center gap-x-[3px] whitespace-nowrap tabular-nums', className), children: [_jsx("span", { className: "text-right", children: parts.day }), _jsx("span", { className: "text-center", children: parts.month }), _jsx("span", { className: "text-left", children: parts.year })] }));
}
export default FormattedDate;
