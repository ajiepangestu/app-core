import React from 'react';
import { type BadgeSize, type BadgeTone } from './Badge.js';
export declare const DEFAULT_HASH_TONES: BadgeTone[];
export declare function pickHashTone(value?: string | null, fallbackTones?: readonly BadgeTone[], knownTones?: Record<string, BadgeTone>, id?: number | null): BadgeTone;
export interface HashBadgeProps {
    id?: number | null;
    label?: string | null;
    title?: string;
    size?: BadgeSize;
    className?: string;
    knownTones?: Record<string, BadgeTone>;
    fallbackTones?: readonly BadgeTone[];
    circleWhenShort?: boolean;
    fullWidth?: boolean;
}
export declare function HashBadge({ id, label, title, size, className, knownTones, fallbackTones, circleWhenShort, fullWidth, }: HashBadgeProps): React.JSX.Element;
export default HashBadge;
