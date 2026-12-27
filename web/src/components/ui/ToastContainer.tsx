'use client'

import React, { useEffect, useRef, useState } from 'react'
import { type AlertType, type ToastItem as ToastItemData, useAlert } from '../../context/AlertContext.js'

export interface ToastLabels {
  success?: string
  error?: string
  warning?: string
  info?: string
  dismissAriaLabel?: string
  regionAriaLabel?: string
}

export interface ToastContainerProps {
  labels?: ToastLabels
  onNavigate?: (href: string) => void
}

interface ToastStyleConfig {
  containerClass: string
  iconWrapperClass: string
  iconAnimationClass: string
  titleClass: string
  progressClass: string
  icon: React.ReactNode
  defaultTitle: string
}

function SuccessIcon() {
  return (
    <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  )
}

function ErrorIcon() {
  return (
    <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="m15 9-6 6" />
      <path d="m9 9 6 6" />
    </svg>
  )
}

function WarningIcon() {
  return (
    <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  )
}

function InfoIcon() {
  return (
    <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  )
}

function ArrowUpRightIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 7h10v10" />
      <path d="M7 17 17 7" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  )
}

function getToastStyles(labels?: ToastLabels): Record<AlertType, ToastStyleConfig> {
  return {
    success: {
      containerClass: 'border-success-200/90 bg-white/95 dark:border-success-500/30 dark:bg-gray-900/95',
      iconWrapperClass:
        'bg-success-50 text-success-600 ring-1 ring-success-200/70 dark:bg-success-500/15 dark:text-success-400 dark:ring-success-500/25',
      iconAnimationClass: 'animate-toast-icon-pop',
      titleClass: 'text-success-800 dark:text-success-300',
      progressClass: 'bg-success-500',
      icon: <SuccessIcon />,
      defaultTitle: labels?.success ?? 'Berhasil',
    },
    error: {
      containerClass: 'border-error-300 bg-error-50/95 dark:border-error-500/40 dark:bg-gray-900/95',
      iconWrapperClass:
        'bg-error-100 text-error-600 ring-1 ring-error-300/80 dark:bg-error-500/20 dark:text-error-400 dark:ring-error-500/30',
      iconAnimationClass: 'animate-toast-icon-shake',
      titleClass: 'text-error-800 dark:text-error-300',
      progressClass: 'bg-error-500',
      icon: <ErrorIcon />,
      defaultTitle: labels?.error ?? 'Terjadi Kesalahan',
    },
    warning: {
      containerClass: 'border-warning-200/90 bg-white/95 dark:border-warning-500/30 dark:bg-gray-900/95',
      iconWrapperClass:
        'bg-warning-50 text-warning-600 ring-1 ring-warning-200/70 dark:bg-warning-500/15 dark:text-warning-400 dark:ring-warning-500/25',
      iconAnimationClass: 'animate-toast-icon-pop',
      titleClass: 'text-warning-800 dark:text-warning-300',
      progressClass: 'bg-warning-500',
      icon: <WarningIcon />,
      defaultTitle: labels?.warning ?? 'Peringatan',
    },
    info: {
      containerClass: 'border-brand-200/90 bg-white/95 dark:border-brand-500/30 dark:bg-gray-900/95',
      iconWrapperClass:
        'bg-brand-50 text-brand-600 ring-1 ring-brand-200/70 dark:bg-brand-500/15 dark:text-brand-400 dark:ring-brand-500/25',
      iconAnimationClass: 'animate-toast-icon-pop',
      titleClass: 'text-brand-800 dark:text-brand-300',
      progressClass: 'bg-brand-500',
      icon: <InfoIcon />,
      defaultTitle: labels?.info ?? 'Informasi',
    },
  }
}

interface ToastCardProps {
  toast: ToastItemData
  onDismiss: (id: string) => void
  onNavigate?: (href: string) => void
  styles: Record<AlertType, ToastStyleConfig>
  dismissAriaLabel: string
}

function ToastCard({ toast, onDismiss, onNavigate, styles, dismissAriaLabel }: ToastCardProps) {
  const [isPaused, setIsPaused] = useState(false)
  const remainingRef = useRef(toast.duration)
  const startedAtRef = useRef<number>(0)
  const style = styles[toast.type]

  useEffect(() => {
    if (toast.isClosing || isPaused) return

    startedAtRef.current = Date.now()
    const timer = window.setTimeout(() => {
      onDismiss(toast.id)
    }, remainingRef.current)

    return () => {
      window.clearTimeout(timer)
      const elapsed = Date.now() - startedAtRef.current
      remainingRef.current = Math.max(0, remainingRef.current - elapsed)
    }
  }, [toast.id, toast.isClosing, isPaused, onDismiss])

  const handleCardClick = () => {
    if (!toast.href) return
    onDismiss(toast.id)
    if (onNavigate) {
      onNavigate(toast.href)
    } else if (typeof window !== 'undefined') {
      window.location.assign(toast.href)
    }
  }

  return (
    <div
      role="alert"
      aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
      data-toast-type={toast.type}
      onClick={handleCardClick}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
      onTouchCancel={() => setIsPaused(false)}
      className={`pointer-events-auto relative w-full overflow-hidden rounded-xl border shadow-lg backdrop-blur-md transition-all duration-200 ${
        toast.href ? 'cursor-pointer hover:brightness-[0.98] dark:hover:brightness-110' : ''
      } ${style.containerClass} ${toast.isClosing ? 'animate-toast-exit' : 'animate-toast-enter'}`}
    >
      <div className="flex items-start gap-3 px-3.5 py-3">
        <div
          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${style.iconWrapperClass} ${style.iconAnimationClass}`}
        >
          {style.icon}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <p className={`text-xs font-semibold leading-4 ${style.titleClass}`}>{toast.title || style.defaultTitle}</p>
            {toast.href && <ArrowUpRightIcon className={`h-3.5 w-3.5 shrink-0 ${style.titleClass}`} />}
          </div>
          <p className="mt-0.5 whitespace-pre-wrap break-words text-xs leading-4.5 text-gray-600 dark:text-gray-300">
            {toast.message}
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onDismiss(toast.id)
          }}
          aria-label={dismissAriaLabel}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:text-gray-500 dark:hover:bg-gray-800 dark:hover:text-gray-300"
        >
          <CloseIcon />
        </button>
      </div>

      <div className="h-0.5 w-full bg-gray-100 dark:bg-gray-800/80">
        <div
          className={`animate-toast-progress h-full w-full ${style.progressClass}`}
          style={{
            animationDuration: `${toast.duration}ms`,
            animationPlayState: isPaused || toast.isClosing ? 'paused' : 'running',
          }}
        />
      </div>
    </div>
  )
}

export function ToastContainer({ labels, onNavigate }: ToastContainerProps = {}) {
  const { toasts, dismissToast } = useAlert()

  if (toasts.length === 0) return null

  const styles = getToastStyles(labels)
  const dismissAriaLabel = labels?.dismissAriaLabel ?? 'Tutup notifikasi'

  return (
    <div
      aria-label={labels?.regionAriaLabel ?? 'Notifikasi'}
      className="pointer-events-none fixed inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-[100000] flex flex-col gap-2 sm:inset-x-auto sm:top-4 sm:right-4 sm:w-[380px]"
    >
      {toasts.map((toast) => (
        <ToastCard
          key={toast.id}
          toast={toast}
          onDismiss={dismissToast}
          onNavigate={onNavigate}
          styles={styles}
          dismissAriaLabel={dismissAriaLabel}
        />
      ))}
    </div>
  )
}

export default ToastContainer
