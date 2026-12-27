import React from 'react'

const CHECKBOX_COMPACT_CLASSES = [
  'h-3.5 w-3.5',
  'cursor-pointer appearance-none rounded-[3px] border',
  'border-gray-300 checked:border-transparent checked:bg-brand-500',
  'focus:ring-1 focus:ring-brand-400 focus:ring-offset-0',
  'disabled:opacity-60 dark:border-gray-600',
  'transition-all duration-150',
].join(' ')

export interface CheckboxProps {
  label?: React.ReactNode
  checked: boolean
  className?: string
  id?: string
  onChange: (checked: boolean) => void
  disabled?: boolean
  size?: 'xs' | 'sm' | 'md' | 'lg'
}

const CHECKBOX_SIZES = {
  xs: { box: 'h-3 w-3', text: 'text-[9px]', iconSize: 10 },
  sm: { box: 'h-3.5 w-3.5', text: 'text-[10px]', iconSize: 12 },
  md: { box: 'h-4 w-4', text: 'text-xs', iconSize: 14 },
  lg: { box: 'h-5 w-5', text: 'text-sm', iconSize: 16 },
} as const

export const Checkbox: React.FC<CheckboxProps> = ({
  label,
  checked,
  id,
  onChange,
  className = '',
  disabled = false,
  size = 'sm',
}) => {
  const sz = CHECKBOX_SIZES[size] || CHECKBOX_SIZES.sm

  return (
    <label
      className={`inline-flex items-center gap-1.5 cursor-pointer ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
    >
      <div className={`relative inline-flex items-center justify-center ${sz.box} flex-shrink-0`}>
        <input
          id={id}
          type="checkbox"
          className={`absolute inset-0 ${CHECKBOX_COMPACT_CLASSES} ${className}`}
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          disabled={disabled}
        />
        {checked && (
          <svg
            className="pointer-events-none relative z-10 animate-check-pop"
            xmlns="http://www.w3.org/2000/svg"
            width={sz.iconSize}
            height={sz.iconSize}
            viewBox="0 0 14 14"
            fill="none"
          >
            <path
              d="M11.6666 3.5L5.24992 9.91667L2.33325 7"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
      {label && (
        <span
          className={`${sz.text} font-medium text-gray-700 dark:text-gray-300 leading-none select-none whitespace-nowrap`}
        >
          {label}
        </span>
      )}
    </label>
  )
}

export default Checkbox
