import React from 'react';
export interface ComponentCardProps {
    title?: string;
    children: React.ReactNode;
    className?: string;
    bodyClassName?: string;
    desc?: string;
    dateRangePickerEnabled?: boolean;
    dateRangePickerPlaceholder?: string;
    dateRangePickerOnChange?: (date: Date[]) => void;
    searchEnabled?: boolean;
    searchPlaceholder?: string;
    searchOnChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
    statusRightCornerEnabled?: boolean;
    statusRightCorner?: React.ReactNode;
    footer?: React.ReactNode;
    footerEnabled?: boolean;
    headerEnabled?: boolean;
}
export declare const ComponentCard: React.FC<ComponentCardProps>;
export default ComponentCard;
