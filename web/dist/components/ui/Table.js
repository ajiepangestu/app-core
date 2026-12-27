import { jsx as _jsx } from "react/jsx-runtime";
import { cn } from './cn.js';
export const Table = ({ children, className = '' }) => {
    return _jsx("table", { className: cn('min-w-full', className), children: children });
};
export const TableHeader = ({ children, className = '' }) => {
    return _jsx("thead", { className: className, children: children });
};
export const TableBody = ({ children, className = '' }) => {
    return _jsx("tbody", { className: className, children: children });
};
export const TableFooter = ({ children, className = '' }) => {
    return _jsx("tfoot", { className: className, children: children });
};
export const TableRow = ({ children, className = '', style }) => {
    return (_jsx("tr", { className: className, style: style, children: children }));
};
export const TableCell = ({ children, isHeader = false, className = '', colSpan, }) => {
    const CellTag = isHeader ? 'th' : 'td';
    return (_jsx(CellTag, { colSpan: colSpan, className: className, children: children }));
};
export default Table;
