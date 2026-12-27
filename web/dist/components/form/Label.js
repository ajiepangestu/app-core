import { jsx as _jsx } from "react/jsx-runtime";
import { cn } from '../ui/cn.js';
export function Label({ children, htmlFor, className = '', ...props }) {
    return (_jsx("label", { htmlFor: htmlFor, className: cn('mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap', className), ...props, children: children }));
}
export default Label;
