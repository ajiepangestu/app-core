import { jsx as _jsx } from "react/jsx-runtime";
import { cn } from '../ui/cn.js';
import SummaryCard from './SummaryCard.js';
export function SummaryPanel({ items, columns, gap = 'gap-3', className }) {
    const cols = columns ?? Math.min(items.length, 4);
    const gridCols = {
        2: 'grid-cols-2',
        3: 'grid-cols-3',
        4: 'grid-cols-2 lg:grid-cols-4',
    }[cols] ?? 'grid-cols-2';
    return (_jsx("div", { className: cn('grid', gridCols, gap, className), children: items.map((item, i) => (_jsx(SummaryCard, { compact: true, tone: item.tone ?? 'neutral', ...item }, i))) }));
}
export default SummaryPanel;
