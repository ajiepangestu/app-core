import React from 'react'
import { cn } from '../ui/cn.js'

export interface TextAreaFieldProps {
  label?: string
  name: string
  value: string
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void
  placeholder?: string
  required?: boolean
  rows?: number
  icon?: React.ReactNode
  className?: string
  error?: boolean | string
  hint?: string
  disabled?: boolean
  readOnly?: boolean
  size?: 'xs' | 'sm' | 'md' | 'lg'
}

export function TextAreaField({
  label,
  name,
  value,
  onChange,
  placeholder,
  required = false,
  rows = 3,
  icon,
  className = '',
  error = false,
  hint,
  disabled = false,
  readOnly = false,
  size = 'md',
}: TextAreaFieldProps) {
  const hasError = typeof error === 'string' ? true : error
  const errorMessage = typeof error === 'string' ? error : ''
  const isInactive = disabled || readOnly

  const fontSizeClasses = {
    xs: 'text-theme-2xs',
    sm: 'text-theme-dense',
    md: 'text-xs',
    lg: 'text-sm',
  }[size]

  const paddingClasses = {
    xs: `${icon ? 'pl-8' : 'px-2.5'} pr-2.5 pt-1.5 pb-1.5 rounded-md`,
    sm: `${icon ? 'pl-9.5' : 'px-3.5'} pr-3.5 pt-2 pb-2 rounded-lg`,
    md: `${icon ? 'pl-11' : 'px-4.5'} pr-4.5 pt-2.5 pb-2.5 rounded-lg`,
    lg: `${icon ? 'pl-12' : 'px-5'} pr-5 pt-3 pb-3 rounded-xl`,
  }[size]

  const isCompact = size === 'xs' || size === 'sm'

  let baseClasses = `w-full appearance-none ${fontSizeClasses} ${paddingClasses} leading-5 shadow-theme-xs focus:ring-3 focus:outline-hidden resize-vertical text-gray-800 placeholder:text-gray-400 dark:text-white/90 dark:placeholder:text-white/30`

  if (hasError) {
    baseClasses += isCompact
      ? ' border border-error-500 bg-gray-100 dark:bg-gray-800 focus:bg-white dark:focus:bg-gray-700 focus:ring-error-500/10'
      : ' border border-error-500 bg-white dark:bg-gray-900 focus:border-error-300 focus:ring-error-500/10'
  } else if (isCompact) {
    baseClasses +=
      ' border-none bg-gray-100 dark:bg-gray-800 focus:bg-white dark:focus:bg-gray-700 focus:ring-1 focus:ring-brand-500'
  } else {
    baseClasses +=
      ' border border-gray-300 bg-white focus:border-brand-300 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:focus:border-brand-800'
  }

  if (isInactive) {
    baseClasses +=
      ' bg-gray-100 text-gray-800 font-medium border-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700 cursor-not-allowed'
  }

  const textareaClasses = cn(baseClasses, className)

  return (
    <div className="space-y-1">
      {label && (
        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-400 whitespace-nowrap">
          {label} {required && <span className="text-error-500">*</span>}
        </label>
      )}

      <div className="relative">
        {icon && <div className="absolute top-2 left-3 text-gray-400">{icon}</div>}
        <textarea
          name={name}
          value={value}
          onChange={onChange}
          required={required}
          placeholder={placeholder}
          rows={rows}
          disabled={disabled}
          readOnly={readOnly}
          className={textareaClasses}
        />
      </div>

      {hint && <p className="text-[11px] text-gray-500 dark:text-gray-400">{hint}</p>}
      {errorMessage && <p className="text-xs text-error-500">{errorMessage}</p>}
    </div>
  )
}

export default TextAreaField
