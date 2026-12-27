import React from 'react';
import { type BadgeSize, type BadgeTone } from '../ui/Badge.js';
export interface RoleBadgeConfig {
    label: string;
    tone: BadgeTone;
}
export interface RoleIndicatorProps {
    role: string;
    roleMap?: Record<string, RoleBadgeConfig>;
    fallbackLabel?: string;
    fallbackTone?: BadgeTone;
    size?: BadgeSize;
    className?: string;
}
export declare function RoleIndicator({ role, roleMap, fallbackLabel, fallbackTone, size, className, }: RoleIndicatorProps): React.JSX.Element;
export default RoleIndicator;
