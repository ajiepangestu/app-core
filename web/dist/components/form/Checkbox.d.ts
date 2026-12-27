import React from 'react';
export interface CheckboxProps {
    label?: React.ReactNode;
    checked: boolean;
    className?: string;
    id?: string;
    onChange: (checked: boolean) => void;
    disabled?: boolean;
    size?: 'xs' | 'sm' | 'md' | 'lg';
}
export declare const Checkbox: React.FC<CheckboxProps>;
export default Checkbox;
