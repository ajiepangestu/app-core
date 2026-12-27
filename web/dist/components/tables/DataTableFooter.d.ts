import React from 'react';
export type DataTableFooterSize = 'xs' | 'sm' | 'md' | 'lg';
export declare const DEFAULT_DATA_TABLE_FOOTER_SIZE_CLASSES: Record<DataTableFooterSize, string>;
export interface DataTableFooterProps {
    endIndex: number;
    totalData?: number;
    countLoading?: boolean;
    tableSize?: DataTableFooterSize;
    sizeClasses?: Record<DataTableFooterSize, string>;
    containerClassName?: string;
    textClassName?: string;
}
export declare function DataTableFooter({ endIndex, totalData, countLoading, tableSize, sizeClasses, containerClassName, textClassName, }: DataTableFooterProps): React.JSX.Element | null;
export default DataTableFooter;
