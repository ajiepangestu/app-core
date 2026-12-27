import { jsx as _jsx } from "react/jsx-runtime";
import Badge from './Badge.js';
import { cn } from './cn.js';
export const DEFAULT_HASH_TONES = [
    'info',
    'success',
    'violet',
    'amber',
    'rose',
    'cyan',
    'orange',
    'teal',
    'purple',
    'pink',
];
const CIRCLE_SIZE_CLASSES = {
    xs: 'w-[18px] h-[18px] min-w-[18px] min-h-[18px] max-w-[18px] max-h-[18px] text-[9px]',
    sm: 'w-[22px] h-[22px] min-w-[22px] min-h-[22px] max-w-[22px] max-h-[22px] text-[10px]',
    md: 'w-[24px] h-[24px] min-w-[24px] min-h-[24px] max-w-[24px] max-h-[24px] text-[11px]',
    lg: 'w-[28px] h-[28px] min-w-[28px] min-h-[28px] max-w-[28px] max-h-[28px] text-xs',
};
export function pickHashTone(value, fallbackTones = DEFAULT_HASH_TONES, knownTones = {}, id) {
    if (id !== undefined && id !== null && id > 0) {
        return fallbackTones[(id - 1) % fallbackTones.length];
    }
    if (!value || value === '-')
        return 'neutral';
    const key = value.trim().toUpperCase();
    if (knownTones[key]) {
        return knownTones[key];
    }
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
        hash = (hash << 5) - hash + key.charCodeAt(i);
        hash |= 0;
    }
    return fallbackTones[Math.abs(hash) % fallbackTones.length];
}
export function HashBadge({ id, label, title, size = 'sm', className = '', knownTones, fallbackTones, circleWhenShort = false, fullWidth = false, }) {
    const text = label?.trim() || '-';
    const isCircle = circleWhenShort && text.length <= 2;
    const tone = text === '-' ? 'neutral' : pickHashTone(text, fallbackTones, knownTones, id);
    const hasWFull = /\bw-full\b/.test(className);
    const cleanClassName = isCircle ? className.replace(/\bw-full\b/g, '').trim() : className;
    const badgeElement = (_jsx(Badge, { tone: tone, size: size, fullWidth: !isCircle && fullWidth, className: cn('justify-center text-center whitespace-nowrap', isCircle ? `aspect-square shrink-0 !p-0 !px-0 !py-0 font-bold leading-none ${CIRCLE_SIZE_CLASSES[size]}` : 'font-semibold', cleanClassName), title: title || text, children: text }));
    if ((hasWFull || fullWidth) && isCircle) {
        return _jsx("div", { className: "flex items-center justify-start w-full", children: badgeElement });
    }
    return badgeElement;
}
export default HashBadge;
