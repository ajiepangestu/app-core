import React from 'react'
import { cn } from '../ui/cn.js'

export type SummaryTone = 'brand' | 'success' | 'warning' | 'error' | 'neutral'

const TONE_CLASSES: Record<SummaryTone, { border: string; iconBg: string; iconText: string }> = {
  neutral: {
    border: 'border-t-gray-800 dark:border-t-gray-500',
    iconBg: 'bg-gray-100 dark:bg-gray-800',
    iconText: 'text-gray-600 dark:text-gray-300',
  },
  brand: {
    border: 'border-t-brand-500',
    iconBg: 'bg-brand-50 dark:bg-brand-500/15',
    iconText: 'text-brand-600 dark:text-brand-400',
  },
  success: {
    border: 'border-t-success-500',
    iconBg: 'bg-success-50 dark:bg-success-500/15',
    iconText: 'text-success-600 dark:text-success-400',
  },
  warning: {
    border: 'border-t-warning-500',
    iconBg: 'bg-warning-50 dark:bg-warning-500/15',
    iconText: 'text-warning-600 dark:text-warning-400',
  },
  error: {
    border: 'border-t-error-500',
    iconBg: 'bg-error-50 dark:bg-error-500/15',
    iconText: 'text-error-600 dark:text-error-400',
  },
}

export interface SummaryCardProps {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  icon?: React.ReactNode
  tone?: SummaryTone
  compact?: boolean
  className?: string
}

export function SummaryCard({
  label,
  value,
  hint,
  icon,
  tone = 'neutral',
  compact = false,
  className = '',
}: SummaryCardProps) {
  const toneClasses = TONE_CLASSES[tone]

  if (compact) {
    return (
      <div
        className={cn(
          'rounded-lg sm:rounded-xl border border-t-2 border-gray-200 bg-white p-1.5 py-1 sm:p-2 sm:py-1.5 shadow-xs dark:border-gray-700 dark:bg-white/[0.03]',
          toneClasses.border,
          className,
        )}
      >
        <div className="flex items-center gap-1.5 sm:gap-3">
          {icon && (
            <span
              className={cn(
                'hidden xs:flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-lg text-xs',
                toneClasses.iconBg,
                toneClasses.iconText,
              )}
            >
              {icon}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <span className="block text-[8px] font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400 truncate">
              {label}
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xs xs:text-sm sm:text-sm font-bold text-gray-900 dark:text-white leading-tight truncate tabular-nums">
                {value}
              </span>
              {hint && (
                <span className="text-[9px] sm:text-[10px] text-gray-500 dark:text-gray-400 whitespace-nowrap hidden sm:inline">
                  • {hint}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'rounded-xl border border-t-4 border-gray-200 bg-white p-3 shadow-xs dark:border-gray-700 dark:bg-white/[0.03]',
        toneClasses.border,
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium tracking-wider text-gray-500 uppercase dark:text-gray-400">
          {label}
        </span>
        {icon && (
          <span
            className={cn(
              'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-sm',
              toneClasses.iconBg,
              toneClasses.iconText,
            )}
          >
            {icon}
          </span>
        )}
      </div>
      <p className="mt-1.5 text-lg font-bold text-gray-900 dark:text-white tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-[10px] text-gray-500 dark:text-gray-400">{hint}</p>}
    </div>
  )
}

export default SummaryCard
