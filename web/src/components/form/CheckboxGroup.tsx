import React from 'react'
import Checkbox from './Checkbox.js'

export type CheckboxGroupValue = string | number
export type CheckboxGroupOption<Value extends CheckboxGroupValue = CheckboxGroupValue> = {
  value: Value
  label: string
}

export type CheckboxGroupProps<Value extends CheckboxGroupValue = CheckboxGroupValue> = {
  options?: CheckboxGroupOption<Value>[]
  value: Value[]
  onChange: (value: Value[]) => void
  className?: string
  loading?: boolean
  error?: string | null
}

export function CheckboxGroup<Value extends CheckboxGroupValue = CheckboxGroupValue>({
  options = [],
  value = [],
  onChange,
  className = '',
  loading = false,
  error = null,
}: CheckboxGroupProps<Value>) {
  if (loading) return <div className="text-[10px] text-gray-500 italic">Memuat...</div>
  if (error) return <div className="text-[10px] text-error-500">{error}</div>

  const currentValue = Array.isArray(value) ? value : []
  if (!options.length) return <div className="text-[10px] text-gray-500 italic">Tidak tersedia</div>

  const defaultLayoutClass =
    className.includes('grid') || className.includes('flex')
      ? className
      : `grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2 items-center ${className}`

  return (
    <div className={defaultLayoutClass}>
      {options.map((option) => (
        <Checkbox
          key={option.value}
          id={`checkbox-${option.value}`}
          label={option.label}
          checked={currentValue.includes(option.value)}
          onChange={(checked) => {
            if (checked) {
              onChange([...currentValue, option.value])
            } else {
              onChange(currentValue.filter((v) => v !== option.value))
            }
          }}
        />
      ))}
    </div>
  )
}

export default CheckboxGroup
