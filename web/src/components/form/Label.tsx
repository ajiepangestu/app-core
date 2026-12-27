import React from 'react'
import { cn } from '../ui/cn.js'

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  children: React.ReactNode
  htmlFor?: string
  className?: string
}

export function Label({ children, htmlFor, className = '', ...props }: LabelProps) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn('mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap', className)}
      {...props}
    >
      {children}
    </label>
  )
}

export default Label
