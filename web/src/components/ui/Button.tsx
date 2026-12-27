import React, { ReactNode } from 'react'
import { cn } from './cn.js'

export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg'
export type ButtonVariant =
  | 'primary'
  | 'outline'
  | 'default'
  | 'secondary'
  | 'danger'
  | 'ghost'
  | 'link'
  | 'chip'
  | 'chipActive'
export type ButtonRounded = 'default' | 'sm' | 'md' | 'lg' | 'full'

export interface ButtonProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'size' | 'onClick'
> {
  children?: ReactNode
  size?: ButtonSize
  variant?: ButtonVariant
  rounded?: ButtonRounded
  startIcon?: ReactNode
  endIcon?: ReactNode
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void
  disabled?: boolean
  loading?: boolean
  iconOnly?: boolean
  fullWidth?: boolean
  className?: string
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'h-[24px] px-2 text-theme-2xs',
  sm: 'h-[30px] px-3 text-theme-dense',
  md: 'h-[36px] px-4 text-xs',
  lg: 'h-[44px] px-6 text-sm',
}

const ICON_ONLY_SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'h-[24px] w-[24px] p-0 text-theme-2xs',
  sm: 'h-[30px] w-[30px] p-0 text-theme-2xs',
  md: 'h-[36px] w-[36px] p-0 text-theme-dense',
  lg: 'h-[42px] w-[42px] p-0 text-xs',
}

const DEFAULT_ROUNDED: Record<ButtonSize, string> = {
  xs: 'rounded-md',
  sm: 'rounded-lg',
  md: 'rounded-lg',
  lg: 'rounded-xl',
}

const ROUNDED_CLASSES: Record<Exclude<ButtonRounded, 'default'>, string> = {
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  full: 'rounded-full',
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-500 text-white hover:bg-brand-600 focus:ring-2 focus:ring-brand-500/30 dark:bg-brand-500 dark:hover:bg-brand-600',
  secondary:
    'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700',
  outline:
    'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700',
  default:
    'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700',
  danger: 'bg-error-600 text-white hover:bg-error-700 focus:ring-2 focus:ring-error-500/30',
  ghost:
    'bg-transparent text-gray-500 hover:bg-gray-100 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200 cursor-pointer',
  link: 'h-auto p-0 bg-transparent border-0 text-brand-600 hover:text-brand-700 hover:underline dark:text-brand-400 dark:hover:text-brand-300 cursor-pointer font-medium',
  chip: 'bg-gray-100 text-gray-700 border border-gray-200 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700 dark:hover:bg-gray-700 cursor-pointer',
  chipActive:
    'bg-brand-600 text-white border border-brand-600 shadow-xs hover:bg-brand-700 dark:bg-brand-500 dark:border-brand-500 cursor-pointer',
}

export const Button: React.FC<ButtonProps> = ({
  children,
  size = 'md',
  variant = 'primary',
  rounded = 'default',
  startIcon,
  endIcon,
  onClick,
  className = '',
  disabled = false,
  loading = false,
  iconOnly = false,
  fullWidth = false,
  type = 'submit',
  ...rest
}) => {
  const isDisabled = disabled || loading
  const roundedClass = rounded === 'default' ? DEFAULT_ROUNDED[size] : ROUNDED_CLASSES[rounded]

  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 font-medium whitespace-nowrap transition-colors duration-150 focus:outline-none',
        iconOnly ? ICON_ONLY_SIZE_CLASSES[size] : SIZE_CLASSES[size],
        roundedClass,
        VARIANT_CLASSES[variant],
        fullWidth && 'w-full',
        isDisabled && 'cursor-not-allowed opacity-50',
        className,
      )}
      onClick={onClick}
      disabled={isDisabled}
      {...rest}
    >
      {startIcon && <span className="flex items-center shrink-0">{startIcon}</span>}
      {children}
      {endIcon && <span className="flex items-center shrink-0">{endIcon}</span>}
    </button>
  )
}

export default Button
