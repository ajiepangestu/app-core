import { jsx as _jsx } from "react/jsx-runtime";
import Checkbox from './Checkbox.js';
export function CheckboxGroup({ options = [], value = [], onChange, className = '', loading = false, error = null, }) {
    if (loading)
        return _jsx("div", { className: "text-[10px] text-gray-500 italic", children: "Memuat..." });
    if (error)
        return _jsx("div", { className: "text-[10px] text-error-500", children: error });
    const currentValue = Array.isArray(value) ? value : [];
    if (!options.length)
        return _jsx("div", { className: "text-[10px] text-gray-500 italic", children: "Tidak tersedia" });
    const defaultLayoutClass = className.includes('grid') || className.includes('flex')
        ? className
        : `grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2 items-center ${className}`;
    return (_jsx("div", { className: defaultLayoutClass, children: options.map((option) => (_jsx(Checkbox, { id: `checkbox-${option.value}`, label: option.label, checked: currentValue.includes(option.value), onChange: (checked) => {
                if (checked) {
                    onChange([...currentValue, option.value]);
                }
                else {
                    onChange(currentValue.filter((v) => v !== option.value));
                }
            } }, option.value))) }));
}
export default CheckboxGroup;
