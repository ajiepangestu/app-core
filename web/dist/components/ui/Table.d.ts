import React, { ReactNode } from 'react';
export interface TableProps {
    children: ReactNode;
    className?: string;
}
export interface TableHeaderProps {
    children: ReactNode;
    className?: string;
}
export interface TableBodyProps {
    children: ReactNode;
    className?: string;
}
export interface TableFooterProps {
    children: ReactNode;
    className?: string;
}
export interface TableRowProps {
    children: ReactNode;
    className?: string;
    style?: React.CSSProperties;
}
export interface TableCellProps {
    children: ReactNode;
    isHeader?: boolean;
    className?: string;
    colSpan?: number;
}
export declare const Table: React.FC<TableProps>;
export declare const TableHeader: React.FC<TableHeaderProps>;
export declare const TableBody: React.FC<TableBodyProps>;
export declare const TableFooter: React.FC<TableFooterProps>;
export declare const TableRow: React.FC<TableRowProps>;
export declare const TableCell: React.FC<TableCellProps>;
export default Table;
