import React from 'react'
import { cn } from '../ui/cn.js'
import SummaryCard, { type SummaryTone } from './SummaryCard.js'

export interface SummaryItemConfig {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  icon?: React.ReactNode
  tone?: SummaryTone
}

export interface SummaryPanelProps {
  items: SummaryItemConfig[]
  columns?: 2 | 3 | 4
  gap?: string
  className?: string
}

export function SummaryPanel({ items, columns, gap = 'gap-3', className }: SummaryPanelProps) {
  const cols = columns ?? (Math.min(items.length, 4) as 2 | 3 | 4)
  const gridCols =
    {
      2: 'grid-cols-2',
      3: 'grid-cols-3',
      4: 'grid-cols-2 lg:grid-cols-4',
    }[cols] ?? 'grid-cols-2'

  return (
    <div className={cn('grid', gridCols, gap, className)}>
      {items.map((item, i) => (
        <SummaryCard key={i} compact tone={item.tone ?? 'neutral'} {...item} />
      ))}
    </div>
  )
}

export default SummaryPanel
