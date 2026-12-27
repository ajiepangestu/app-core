import React from 'react';
export interface CurrencyInputProps {
    id?: string;
    label?: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
    required?: boolean;
    icon?: React.ReactNode;
    size?: 'xs' | 'sm' | 'md' | 'lg';
    className?: string;
    onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
    inputRef?: React.Ref<HTMLInputElement>;
}
export declare function CurrencyInput({ id, label, value, onChange, placeholder, disabled, required, icon, size, className, onKeyDown, inputRef, }: CurrencyInputProps): React.JSX.Element;
export default CurrencyInput;
