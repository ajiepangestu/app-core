'use client'

import React from 'react'
import Badge from '../ui/Badge.js'

export interface ActiveFilterItem {
  key: string
  label: string
  value?: React.ReactNode
  onRemove: () => void
}

export interface ActiveFilterBarProps {
  items: ActiveFilterItem[]
  onResetAll?: () => void
  resetLabel?: string
  className?: string
  labelClassName?: string
  resetButtonClassName?: string
}

export function ActiveFilterBar({
  items,
  onResetAll,
  resetLabel = 'Reset Semua',
  className = 'flex flex-wrap items-center gap-1.5 py-1 text-xs',
  labelClassName = 'text-[10px] uppercase font-semibold text-gray-400 dark:text-gray-500 mr-0.5 select-none',
  resetButtonClassName = 'inline-flex items-center min-h-[22px] px-2.5 py-[2px] text-[10px] font-medium rounded-full text-error-600 dark:text-error-400 border border-error-200 dark:border-error-900/40 hover:bg-error-50 dark:hover:bg-error-950/20 ml-1 cursor-pointer transition-colors',
}: ActiveFilterBarProps) {
  if (!items || items.length === 0) return null

  return (
    <div className={className}>
      <span className={labelClassName}>Filter Aktif:</span>
      {items.map((item) => (
        <Badge key={item.key} tone="neutral" size="sm" className="pl-2.5 pr-1 gap-1">
          {item.value ? (
            <>
              <span className="text-gray-500 font-normal">{item.label}:</span>
              <span className="font-medium text-gray-700 dark:text-gray-200">{item.value}</span>
            </>
          ) : (
            <span className="font-medium text-gray-700 dark:text-gray-200">{item.label}</span>
          )}
          <button
            type="button"
            onClick={item.onRemove}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-0.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer transition-colors"
            title={`Hapus filter ${item.label}`}
          >
            <svg
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </Badge>
      ))}
      {onResetAll && (
        <button type="button" onClick={onResetAll} className={resetButtonClassName}>
          {resetLabel}
        </button>
      )}
    </div>
  )
}

export default ActiveFilterBar
