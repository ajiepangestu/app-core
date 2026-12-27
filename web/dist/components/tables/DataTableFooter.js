import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { formatNumber } from '../../utils/currency.js';
export const DEFAULT_DATA_TABLE_FOOTER_SIZE_CLASSES = {
    xs: 'text-theme-9px',
    sm: 'text-theme-2xs',
    md: 'text-theme-dense',
    lg: 'text-xs',
};
export function DataTableFooter({ endIndex, totalData, countLoading = false, tableSize = 'sm', sizeClasses = DEFAULT_DATA_TABLE_FOOTER_SIZE_CLASSES, containerClassName = 'w-full border-t border-gray-200 bg-white px-3 py-1.5 pb-[calc(0.4rem+env(safe-area-inset-bottom,0px))] sm:pb-2 sm:px-4 sm:py-2 dark:border-gray-800 dark:bg-gray-950 sm:rounded-b-xl', textClassName = 'font-medium text-gray-500 dark:text-gray-400', }) {
    const hasResolvedTotal = typeof totalData === 'number';
    if (hasResolvedTotal && totalData <= 0 && endIndex <= 0)
        return null;
    if (!hasResolvedTotal && !countLoading && endIndex <= 0)
        return null;
    const displayedCount = hasResolvedTotal ? Math.min(endIndex, totalData) : endIndex;
    return (_jsx("div", { className: containerClassName, children: _jsx("div", { className: "flex items-center justify-between", children: _jsx("p", { className: `${sizeClasses[tableSize]} ${textClassName}`, children: hasResolvedTotal ? (`Menampilkan ${formatNumber(displayedCount)} dari ${formatNumber(totalData)} data`) : (_jsxs("span", { className: "inline-flex items-center gap-1", children: [_jsx("span", { children: `Menampilkan ${formatNumber(displayedCount)} dari` }), _jsx("span", { "aria-label": "Memuat total data", children: "..." }), _jsx("span", { children: "data" })] })) }) }) }));
}
export default DataTableFooter;
