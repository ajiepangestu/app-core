import React from 'react';
export type BadgeTone = 'success' | 'warning' | 'error' | 'info' | 'neutral' | 'purple' | 'pink' | 'teal' | 'cyan' | 'orange' | 'lime' | 'violet' | 'rose' | 'sky' | 'amber' | 'fuchsia';
export type BadgeSize = 'xs' | 'sm' | 'md' | 'lg';
export type BadgeRounded = 'full' | 'md' | 'lg' | 'none';
export interface BadgeProps {
    tone?: BadgeTone;
    size?: BadgeSize;
    rounded?: BadgeRounded;
    children: React.ReactNode;
    className?: string;
    title?: string;
    fullWidth?: boolean;
}
export declare function Badge({ tone, size, rounded, children, className, title, fullWidth, }: BadgeProps): React.JSX.Element;
export default Badge;
