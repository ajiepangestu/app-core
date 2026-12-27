import React from 'react';
export interface ChildTableColumn {
    key: string;
    label: string;
    type?: string;
    loadOptions?: (inputValue: string, callback?: any) => any;
    placeholder?: string;
}
export interface ChildTableHeaderProps {
    columns: ChildTableColumn[];
    deleteLabel?: string;
}
export declare function ChildTableHeader({ columns, deleteLabel }: ChildTableHeaderProps): React.JSX.Element;
export default ChildTableHeader;
