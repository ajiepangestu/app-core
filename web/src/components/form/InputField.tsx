'use client'

import React, { useState } from 'react'
import { cn } from '../ui/cn.js'

export interface InputFieldProps {
  type?: 'text' | 'number' | 'email' | 'password' | 'date' | 'time' | string
  id?: string
  name?: string
  placeholder?: string
  defaultValue?: string | number
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>
  inputRef?: React.Ref<HTMLInputElement>
  className?: string
  min?: string
  max?: string
  step?: number
  disabled?: boolean
  readOnly?: boolean
  success?: boolean
  error?: boolean
  value?: string | number
  hint?: string
  label?: string
  required?: boolean
  icon?: React.ReactNode
  suffix?: React.ReactNode
  showPasswordToggle?: boolean
  size?: 'xs' | 'sm' | 'md' | 'lg'
  preserveCase?: boolean
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']
}

function EyeIcon({ off = false }: { off?: boolean }) {
  return off ? (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export const InputField: React.FC<InputFieldProps> = ({
  type = 'text',
  id,
  name,
  placeholder,
  defaultValue,
  onChange,
  onBlur,
  onKeyDown,
  inputRef,
  className = '',
  min,
  max,
  step,
  disabled = false,
  readOnly = false,
  success = false,
  error = false,
  value,
  hint,
  label,
  required = false,
  icon,
  suffix,
  showPasswordToggle = false,
  size = 'md',
  preserveCase = false,
  inputMode,
}) => {
  const [showPassword, setShowPassword] = useState(false)
  const actualType =
    showPasswordToggle && type === 'password' ? (showPassword ? 'text' : 'password') : type
  const hasToggle = showPasswordToggle && type === 'password'
  const isInactive = disabled || readOnly

  const heightClasses = {
    xs: 'h-[24px] rounded-md',
    sm: 'h-[30px] rounded-lg',
    md: 'h-[36px] rounded-lg',
    lg: 'h-[42px] rounded-xl',
  }

  const fontSizeClasses = {
    xs: 'text-theme-dense',
    sm: 'text-theme-dense',
    md: 'text-xs',
    lg: 'text-sm',
  }

  const paddingClasses = {
    xs: `${icon ? 'pl-6.5' : 'px-2'} ${suffix || hasToggle ? 'pr-7' : 'pr-2'} py-0`,
    sm: `${icon ? 'pl-8.5' : 'px-3'} ${suffix || hasToggle ? 'pr-9.5' : 'pr-3'} py-0.5`,
    md: `${icon ? 'pl-11' : 'px-4'} ${suffix || hasToggle ? 'pr-12' : 'pr-4'} py-1.5`,
    lg: `${icon ? 'pl-12' : 'px-5'} ${suffix || hasToggle ? 'pr-13' : 'pr-5'} py-2`,
  }

  const isCompact = size === 'xs' || size === 'sm'

  let baseClasses = `${heightClasses[size]} ${fontSizeClasses[size]} ${paddingClasses[size]} w-full appearance-none leading-5 shadow-theme-xs placeholder:text-gray-400 focus:outline-hidden focus:ring-3 dark:text-white/90 dark:placeholder:text-white/30`

  if (isInactive) {
    baseClasses +=
      ' text-gray-800 font-medium cursor-not-allowed bg-gray-100 dark:bg-gray-800 dark:text-gray-200'
    baseClasses += isCompact ? ' border-none' : ' border border-gray-200 dark:border-gray-700'
  } else if (error) {
    baseClasses += ` text-error-800 border-error-500 focus:ring-3 focus:ring-error-500/10 dark:text-error-400 dark:border-error-500 border ${
      isCompact ? 'bg-gray-100 dark:bg-gray-800 focus:bg-white dark:focus:bg-gray-700' : 'bg-white dark:bg-gray-900'
    }`
  } else if (success) {
    baseClasses += ` text-success-500 border-success-400 focus:ring-success-500/10 focus:border-success-300 dark:text-success-400 dark:border-success-500 border ${
      isCompact ? 'bg-gray-100 dark:bg-gray-800 focus:bg-white dark:focus:bg-gray-700' : 'bg-white dark:bg-gray-900'
    }`
  } else if (isCompact) {
    baseClasses +=
      ' border-none bg-gray-100 dark:bg-gray-800 focus:bg-white dark:focus:bg-gray-700 focus:ring-1 focus:ring-brand-500'
  } else {
    baseClasses +=
      ' border bg-white text-gray-800 border-gray-300 focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:focus:border-brand-800'
  }

  const shouldUppercase =
    !preserveCase &&
    (type === 'text' || type === 'tel') &&
    name !== 'email' &&
    name?.toLowerCase().includes('password') === false &&
    name?.toLowerCase().includes('username') === false

  const isNumeric = type === 'number' || inputMode === 'numeric'

  const inputClasses = cn(
    baseClasses,
    isNumeric && 'tabular-nums',
    shouldUppercase && 'uppercase placeholder:normal-case',
    className,
  )

  return (
    <div className="space-y-1">
      {label && (
        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-400 whitespace-nowrap">
          {label} {required && <span className="text-error-500">*</span>}
        </label>
      )}

      <div className="relative">
        {icon && (
          <div className="absolute top-1/2 left-2.5 -translate-y-1/2 transform text-gray-400">
            {icon}
          </div>
        )}
        <input
          ref={inputRef}
          type={actualType}
          id={id}
          name={name}
          placeholder={placeholder}
          defaultValue={defaultValue}
          onChange={(e) => {
            const raw = e.target.value
            if (shouldUppercase) {
              e.target.value = raw.toUpperCase()
            }
            if (onChange) onChange(e)
          }}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          min={min}
          max={max}
          step={step}
          inputMode={inputMode}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={error || undefined}
          className={inputClasses}
          {...(value !== undefined ? { value } : {})}
        />
        {hasToggle && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
            tabIndex={-1}
          >
            <EyeIcon off={showPassword} />
          </button>
        )}
        {suffix && !hasToggle && (
          <div className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 transform text-sm text-gray-500 dark:text-gray-400">
            {suffix}
          </div>
        )}

        {hint && (
          <p
            className={`mt-1.5 text-xs ${
              error ? 'text-error-500' : success ? 'text-success-500' : 'text-gray-500'
            }`}
          >
            {hint}
          </p>
        )}
      </div>
    </div>
  )
}

export default InputField
