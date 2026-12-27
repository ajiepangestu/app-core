import React from 'react'
import { formatNumber } from '../../utils/currency.js'

export type DataTableFooterSize = 'xs' | 'sm' | 'md' | 'lg'

export const DEFAULT_DATA_TABLE_FOOTER_SIZE_CLASSES: Record<DataTableFooterSize, string> = {
  xs: 'text-theme-9px',
  sm: 'text-theme-2xs',
  md: 'text-theme-dense',
  lg: 'text-xs',
}

export interface DataTableFooterProps {
  endIndex: number
  totalData?: number
  countLoading?: boolean
  tableSize?: DataTableFooterSize
  sizeClasses?: Record<DataTableFooterSize, string>
  containerClassName?: string
  textClassName?: string
}

export function DataTableFooter({
  endIndex,
  totalData,
  countLoading = false,
  tableSize = 'sm',
  sizeClasses = DEFAULT_DATA_TABLE_FOOTER_SIZE_CLASSES,
  containerClassName = 'w-full border-t border-gray-200 bg-white px-3 py-1.5 pb-[calc(0.4rem+env(safe-area-inset-bottom,0px))] sm:pb-2 sm:px-4 sm:py-2 dark:border-gray-800 dark:bg-gray-950 sm:rounded-b-xl',
  textClassName = 'font-medium text-gray-500 dark:text-gray-400',
}: DataTableFooterProps) {
  const hasResolvedTotal = typeof totalData === 'number'
  if (hasResolvedTotal && totalData <= 0 && endIndex <= 0) return null
  if (!hasResolvedTotal && !countLoading && endIndex <= 0) return null

  const displayedCount = hasResolvedTotal ? Math.min(endIndex, totalData) : endIndex

  return (
    <div className={containerClassName}>
      <div className="flex items-center justify-between">
        <p className={`${sizeClasses[tableSize]} ${textClassName}`}>
          {hasResolvedTotal ? (
            `Menampilkan ${formatNumber(displayedCount)} dari ${formatNumber(totalData)} data`
          ) : (
            <span className="inline-flex items-center gap-1">
              <span>{`Menampilkan ${formatNumber(displayedCount)} dari`}</span>
              <span aria-label="Memuat total data">...</span>
              <span>data</span>
            </span>
          )}
        </p>
      </div>
    </div>
  )
}

export default DataTableFooter
