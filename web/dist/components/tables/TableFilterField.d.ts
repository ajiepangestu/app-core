import React from 'react';
export interface TableFilterFieldProps {
    label: string;
    children: React.ReactNode;
    className?: string;
}
export declare function TableFilterField({ label, children, className }: TableFilterFieldProps): React.JSX.Element;
export default TableFilterField;
