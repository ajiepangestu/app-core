'use client'

import React from 'react'
import { cn } from '../ui/cn.js'

export interface TableFilterFieldProps {
  label: string
  children: React.ReactNode
  className?: string
}

export function TableFilterField({ label, children, className = '' }: TableFilterFieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 select-none">{label}</label>
      {children}
    </div>
  )
}

export default TableFilterField
