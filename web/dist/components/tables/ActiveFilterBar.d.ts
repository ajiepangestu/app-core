import React from 'react';
export interface ActiveFilterItem {
    key: string;
    label: string;
    value?: React.ReactNode;
    onRemove: () => void;
}
export interface ActiveFilterBarProps {
    items: ActiveFilterItem[];
    onResetAll?: () => void;
    resetLabel?: string;
    className?: string;
    labelClassName?: string;
    resetButtonClassName?: string;
}
export declare function ActiveFilterBar({ items, onResetAll, resetLabel, className, labelClassName, resetButtonClassName, }: ActiveFilterBarProps): React.JSX.Element | null;
export default ActiveFilterBar;
