'use client';
import { jsx as _jsx } from "react/jsx-runtime";
import { formatCurrencyInput } from '../../utils/currency.js';
import { cn } from '../ui/cn.js';
import InputField from './InputField.js';
export function CurrencyInput({ id, label, value, onChange, placeholder = '0', disabled = false, required = false, icon, size = 'md', className = '', onKeyDown, inputRef, }) {
    const handleChange = (e) => {
        const val = e.target.value.replace(/[^\d]/g, '');
        if (!val || val === '0') {
            onChange('');
            return;
        }
        onChange(formatCurrencyInput(val));
    };
    return (_jsx(InputField, { id: id, type: "text", inputMode: "numeric", label: label, value: value, onChange: handleChange, placeholder: placeholder, disabled: disabled, required: required, icon: icon, size: size, onKeyDown: onKeyDown, inputRef: inputRef, className: cn('tabular-nums font-medium', className) }));
}
export default CurrencyInput;
