'use client'

import React from 'react'
import { formatCurrencyInput } from '../../utils/currency.js'
import { cn } from '../ui/cn.js'
import InputField from './InputField.js'

export interface CurrencyInputProps {
  id?: string
  label?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  required?: boolean
  icon?: React.ReactNode
  size?: 'xs' | 'sm' | 'md' | 'lg'
  className?: string
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>
  inputRef?: React.Ref<HTMLInputElement>
}

export function CurrencyInput({
  id,
  label,
  value,
  onChange,
  placeholder = '0',
  disabled = false,
  required = false,
  icon,
  size = 'md',
  className = '',
  onKeyDown,
  inputRef,
}: CurrencyInputProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^\d]/g, '')
    if (!val || val === '0') {
      onChange('')
      return
    }
    onChange(formatCurrencyInput(val))
  }

  return (
    <InputField
      id={id}
      type="text"
      inputMode="numeric"
      label={label}
      value={value}
      onChange={handleChange}
      placeholder={placeholder}
      disabled={disabled}
      required={required}
      icon={icon}
      size={size}
      onKeyDown={onKeyDown}
      inputRef={inputRef}
      className={cn('tabular-nums font-medium', className)}
    />
  )
}

export default CurrencyInput
