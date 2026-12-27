import { jsx as _jsx } from "react/jsx-runtime";
import { TableCell, TableHeader, TableRow } from '../ui/Table.js';
export function ChildTableHeader({ columns, deleteLabel = 'Hapus?' }) {
    return (_jsx(TableHeader, { className: "border-b border-gray-200 dark:border-gray-700", children: _jsx(TableRow, { children: [...columns, { key: 'delete', label: deleteLabel }].map((column, index) => (_jsx(TableCell, { isHeader: true, className: `px-2 py-1.5 text-left text-theme-2xs font-semibold uppercase tracking-wider whitespace-nowrap text-gray-600 dark:text-gray-300 ${column.key === 'amount'
                    ? 'min-w-[100px]'
                    : column.key === 'date'
                        ? 'min-w-[90px]'
                        : column.key === 'remarks'
                            ? 'min-w-[80px]'
                            : 'min-w-[70px]'}`, children: column.label }, `${column.key}-${index}`))) }) }));
}
export default ChildTableHeader;
