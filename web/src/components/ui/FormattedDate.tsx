'use client'

import React from 'react'
import { parseDateShortParts } from '../../utils/date.js'
import { cn } from './cn.js'

export interface FormattedDateProps {
  date?: string | null
  className?: string
}

/**
 * Renders a short Indonesian date (e.g. "1 Des 2026", "29 Agu 2029") with fixed-width
 * day, month, and year columns so dates align vertically across table rows.
 */
export function FormattedDate({ date, className }: FormattedDateProps) {
  const parts = parseDateShortParts(date)
  if (!parts) {
    return <span className={className}>-</span>
  }

  return (
    <span
      className={cn(
        'inline-grid grid-cols-[2ch_1.9em_4ch] items-center gap-x-[3px] whitespace-nowrap tabular-nums',
        className,
      )}
    >
      <span className="text-right">{parts.day}</span>
      <span className="text-center">{parts.month}</span>
      <span className="text-left">{parts.year}</span>
    </span>
  )
}

export default FormattedDate
