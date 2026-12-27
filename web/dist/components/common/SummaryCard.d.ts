import React from 'react';
export type SummaryTone = 'brand' | 'success' | 'warning' | 'error' | 'neutral';
export interface SummaryCardProps {
    label: string;
    value: React.ReactNode;
    hint?: React.ReactNode;
    icon?: React.ReactNode;
    tone?: SummaryTone;
    compact?: boolean;
    className?: string;
}
export declare function SummaryCard({ label, value, hint, icon, tone, compact, className, }: SummaryCardProps): React.JSX.Element;
export default SummaryCard;
