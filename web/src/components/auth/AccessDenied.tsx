'use client'

import React from 'react'
import { cn } from '../ui/cn.js'

export interface AccessDeniedProps {
  message?: string
  title?: string
  hint?: string
  className?: string
  icon?: React.ReactNode
}

function DefaultShieldXIcon() {
  return (
    <svg
      className="w-12 h-12 text-error-600 dark:text-error-400"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m14.5 9.5-5 5" />
      <path d="m9.5 9.5 5 5" />
    </svg>
  )
}

export function AccessDenied({
  message = 'Anda tidak memiliki akses untuk melihat halaman ini',
  title = 'Akses Terbatas',
  hint = 'Hubungi administrator jika Anda merasa ini adalah kesalahan.',
  className = '',
  icon,
}: AccessDeniedProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center min-h-[400px] text-center', className)}>
      <div className="mb-6 p-4 bg-error-100 rounded-2xl dark:bg-error-950/40">
        {icon ?? <DefaultShieldXIcon />}
      </div>
      <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">{title}</h2>
      <p className="text-gray-600 dark:text-gray-400 max-w-md">{message}</p>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">{hint}</p>
    </div>
  )
}

export default AccessDenied
