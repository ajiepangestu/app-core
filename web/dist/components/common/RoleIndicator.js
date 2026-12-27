import { jsx as _jsx } from "react/jsx-runtime";
import Badge from '../ui/Badge.js';
export function RoleIndicator({ role, roleMap = {}, fallbackLabel, fallbackTone = 'neutral', size = 'xs', className = '', }) {
    const config = roleMap[role] ?? {
        label: fallbackLabel ?? (role || 'User'),
        tone: fallbackTone,
    };
    return (_jsx(Badge, { tone: config.tone, size: size, className: className, children: config.label }));
}
export default RoleIndicator;
