'use client'

import React, { useEffect, useRef } from 'react'
import { cn } from './cn.js'

export type ModalSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl'

export interface ModalProps {
  isOpen: boolean
  onClose: () => void
  closeable?: boolean
  className?: string
  children: React.ReactNode
  showCloseButton?: boolean
  closeButtonVariant?: 'default' | 'red'
  isFullscreen?: boolean
  backdropBlur?: number
  zIndex?: number
  title?: string
  subtitle?: string
  headerIcon?: React.ReactNode
  footer?: React.ReactNode
  maxHeight?: string
  compact?: boolean
  size?: ModalSize
  renderInPortal?: (content: React.ReactNode) => React.ReactNode
}

const MODAL_SIZE_CLASSES: Record<ModalSize, string> = {
  xs: 'max-w-xs',
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-3xl',
  '4xl': 'max-w-4xl',
  '5xl': 'max-w-5xl',
}

function CloseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M6.04289 16.5413C5.65237 16.9318 5.65237 17.565 6.04289 17.9555C6.43342 18.346 7.06658 18.346 7.45711 17.9555L11.9987 13.4139L16.5408 17.956C16.9313 18.3466 17.5645 18.3466 17.955 17.956C18.3455 17.5655 18.3455 16.9323 17.955 16.5418L13.4129 11.9997L17.955 7.4576C18.3455 7.06707 18.3455 6.43391 17.955 6.04338C17.5645 5.65286 16.9313 5.65286 16.5408 6.04338L11.9987 10.5855L7.45711 6.0439C7.06658 5.65338 6.43342 5.65338 6.04289 6.0439C5.65237 6.43442 5.65237 7.06759 6.04289 7.45811L10.5845 11.9997L6.04289 16.5413Z"
        fill="currentColor"
      />
    </svg>
  )
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  closeable = true,
  children,
  className,
  showCloseButton = true,
  closeButtonVariant = 'default',
  isFullscreen = false,
  backdropBlur = 8,
  zIndex = 99999,
  title,
  subtitle,
  headerIcon,
  footer,
  maxHeight,
  compact = false,
  size = 'md',
  renderInPortal,
}) => {
  const modalRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && closeable) {
        onClose()
      }
    }

    if (isOpen && typeof document !== 'undefined') {
      document.addEventListener('keydown', handleEscape)
    }

    return () => {
      if (typeof document !== 'undefined') {
        document.removeEventListener('keydown', handleEscape)
      }
    }
  }, [isOpen, onClose, closeable])

  useEffect(() => {
    if (typeof document !== 'undefined') {
      if (isOpen) {
        document.body.style.overflow = 'hidden'
      } else {
        document.body.style.overflow = 'unset'
      }

      return () => {
        document.body.style.overflow = 'unset'
      }
    }
  }, [isOpen])

  if (!isOpen) return null

  const hasStructuredHeader = Boolean(title)
  const sizeClass = MODAL_SIZE_CLASSES[size] || MODAL_SIZE_CLASSES.md

  const contentClasses = isFullscreen
    ? 'w-full h-full transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]'
    : `relative w-full ${sizeClass} max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3.5rem)] rounded-xl bg-white dark:bg-gray-900 shadow-xl border border-gray-200/80 dark:border-gray-800 ${compact ? 'overflow-visible' : 'overflow-hidden'} flex flex-col transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]`

  const modalContent = (
    <div
      className="modal fixed inset-0 z-99999 flex items-center justify-center overflow-y-auto p-3 sm:p-4 transition-all duration-300 ease-out"
      style={{ zIndex }}
    >
      {!isFullscreen && (
        <div
          className="fixed inset-0 h-full w-full bg-gray-900/40 animate-fadeIn transition-opacity duration-300 ease-out"
          style={{ backdropFilter: `blur(${backdropBlur}px)` }}
          onClick={() => {
            if (closeable) onClose()
          }}
        />
      )}
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label={title || undefined}
        className={cn(contentClasses, 'animate-scaleIn', className)}
        style={maxHeight ? { maxHeight } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        {hasStructuredHeader && (
          <div className="flex items-center justify-between border-b border-gray-100 bg-white px-3 py-1.5 sm:px-3.5 sm:py-2 dark:border-gray-800 dark:bg-gray-900 shrink-0 transition-colors duration-200 rounded-t-xl">
            <div className="flex items-center gap-1.5 sm:gap-2">
              {headerIcon && (
                <div className="rounded-lg bg-brand-50 p-1 dark:bg-brand-900/20 shrink-0">{headerIcon}</div>
              )}
              <div>
                <h2 className="text-[11px] sm:text-xs font-bold text-gray-900 dark:text-white leading-tight uppercase tracking-wider">
                  {title}
                </h2>
                {subtitle && <p className="text-[10px] text-gray-500 dark:text-gray-400">{subtitle}</p>}
              </div>
            </div>
            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup modal"
                className="flex h-6 w-6 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-300 shrink-0"
              >
                <CloseIcon />
              </button>
            )}
          </div>
        )}

        <div
          className={cn(
            'transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
            compact ? 'flex-1 overflow-visible' : 'flex-1 overflow-y-auto min-h-0',
            !hasStructuredHeader && 'rounded-t-xl',
            !footer && 'rounded-b-xl',
          )}
        >
          {!hasStructuredHeader && showCloseButton && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal"
              className={
                closeButtonVariant === 'default'
                  ? 'absolute top-2.5 right-2.5 z-999 flex h-6 w-6 items-center justify-center rounded-lg bg-gray-100 text-gray-400 transition-colors hover:bg-gray-200 hover:text-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white'
                  : 'absolute top-2.5 right-2.5 z-999 flex h-6 w-6 items-center justify-center rounded-lg bg-error-400 text-white transition-colors hover:bg-error-600'
              }
            >
              <CloseIcon />
            </button>
          )}
          <div>{children}</div>
        </div>

        {footer && (
          <div className="border-t border-gray-100 bg-gray-50/60 px-3 py-1.5 sm:px-3.5 sm:py-2 dark:border-gray-800 dark:bg-gray-900/60 shrink-0 rounded-b-xl">
            {footer}
          </div>
        )}
      </div>
    </div>
  )

  return renderInPortal ? renderInPortal(modalContent) : modalContent
}

export default Modal
