import React from 'react';
import { type SummaryTone } from './SummaryCard.js';
export interface SummaryItemConfig {
    label: string;
    value: React.ReactNode;
    hint?: React.ReactNode;
    icon?: React.ReactNode;
    tone?: SummaryTone;
}
export interface SummaryPanelProps {
    items: SummaryItemConfig[];
    columns?: 2 | 3 | 4;
    gap?: string;
    className?: string;
}
export declare function SummaryPanel({ items, columns, gap, className }: SummaryPanelProps): React.JSX.Element;
export default SummaryPanel;
