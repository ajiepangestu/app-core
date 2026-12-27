import React from 'react';
export interface TextAreaFieldProps {
    label?: string;
    name: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
    placeholder?: string;
    required?: boolean;
    rows?: number;
    icon?: React.ReactNode;
    className?: string;
    error?: boolean | string;
    hint?: string;
    disabled?: boolean;
    readOnly?: boolean;
    size?: 'xs' | 'sm' | 'md' | 'lg';
}
export declare function TextAreaField({ label, name, value, onChange, placeholder, required, rows, icon, className, error, hint, disabled, readOnly, size, }: TextAreaFieldProps): React.JSX.Element;
export default TextAreaField;
