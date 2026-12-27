import React from 'react'
import { cn } from './cn.js'

export type BadgeTone =
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'neutral'
  | 'purple'
  | 'pink'
  | 'teal'
  | 'cyan'
  | 'orange'
  | 'lime'
  | 'violet'
  | 'rose'
  | 'sky'
  | 'amber'
  | 'fuchsia'

const TONE_CLASSES: Record<BadgeTone, string> = {
  success:
    'bg-success-50 text-success-700 border border-success-200/60 dark:bg-success-900/20 dark:text-success-400 dark:border-success-800/30',
  warning:
    'bg-warning-50 text-warning-700 border border-warning-200/60 dark:bg-warning-900/20 dark:text-warning-400 dark:border-warning-800/30',
  error:
    'bg-error-50 text-error-700 border border-error-200/60 dark:bg-error-900/20 dark:text-error-400 dark:border-error-800/30',
  info: 'bg-brand-50 text-brand-700 border border-brand-200/60 dark:bg-brand-900/20 dark:text-brand-400 dark:border-brand-800/30',
  neutral:
    'bg-gray-100 text-gray-600 border border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700',
  purple:
    'bg-purple-50 text-purple-700 border border-purple-200/60 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-800/30',
  pink: 'bg-pink-50 text-pink-700 border border-pink-200/60 dark:bg-pink-900/20 dark:text-pink-400 dark:border-pink-800/30',
  teal: 'bg-teal-50 text-teal-700 border border-teal-200/60 dark:bg-teal-900/20 dark:text-teal-400 dark:border-teal-800/30',
  cyan: 'bg-cyan-50 text-cyan-700 border border-cyan-200/60 dark:bg-cyan-900/20 dark:text-cyan-400 dark:border-cyan-800/30',
  orange:
    'bg-orange-50 text-orange-700 border border-orange-200/60 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800/30',
  lime: 'bg-lime-50 text-lime-700 border border-lime-200/60 dark:bg-lime-900/20 dark:text-lime-400 dark:border-lime-800/30',
  violet:
    'bg-violet-50 text-violet-700 border border-violet-200/60 dark:bg-violet-900/20 dark:text-violet-400 dark:border-violet-800/30',
  rose: 'bg-rose-50 text-rose-700 border border-rose-200/60 dark:bg-rose-900/20 dark:text-rose-400 dark:border-rose-800/30',
  sky: 'bg-sky-50 text-sky-700 border border-sky-200/60 dark:bg-sky-900/20 dark:text-sky-400 dark:border-sky-800/30',
  amber:
    'bg-amber-50 text-amber-700 border border-amber-200/60 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800/30',
  fuchsia:
    'bg-fuchsia-50 text-fuchsia-700 border border-fuchsia-200/60 dark:bg-fuchsia-900/20 dark:text-fuchsia-400 dark:border-fuchsia-800/30',
}

export type BadgeSize = 'xs' | 'sm' | 'md' | 'lg'
export type BadgeRounded = 'full' | 'md' | 'lg' | 'none'

const SIZE_CLASSES: Record<BadgeSize, string> = {
  xs: 'text-theme-9px px-1.5 py-0 min-h-[18px]',
  sm: 'text-theme-2xs px-2 py-[2px] min-h-[22px]',
  md: 'text-theme-dense px-2.5 py-1 min-h-[24px]',
  lg: 'text-theme-xs px-3 py-1 min-h-[26px]',
}

const ROUNDED_CLASSES: Record<BadgeRounded, string> = {
  full: 'rounded-full',
  md: 'rounded-md',
  lg: 'rounded-lg',
  none: 'rounded-none',
}

export interface BadgeProps {
  tone?: BadgeTone
  size?: BadgeSize
  rounded?: BadgeRounded
  children: React.ReactNode
  className?: string
  title?: string
  fullWidth?: boolean
}

export function Badge({
  tone = 'neutral',
  size = 'sm',
  rounded = 'full',
  children,
  className = '',
  title,
  fullWidth = false,
}: BadgeProps) {
  return (
    <span
      title={title}
      className={cn(
        fullWidth ? 'flex w-full text-center' : 'inline-flex',
        'items-center justify-center gap-1 font-semibold whitespace-nowrap',
        ROUNDED_CLASSES[rounded],
        SIZE_CLASSES[size],
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export default Badge
