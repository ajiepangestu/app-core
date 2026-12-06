'use client'

import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'

export type AlertType = 'success' | 'error' | 'warning' | 'info'

export interface Alert {
  isOpen: boolean
  type: AlertType
  message: string
  title?: string
  buttonText?: string
  callback?: string
  callbackArgs?: string
}

export interface ToastItem {
  id: string
  type: AlertType
  message: string
  title?: string
  href?: string
  duration: number
  isClosing: boolean
}

export interface AlertContextType {
  alert: Alert
  toasts: ToastItem[]
  showAlert: (alert: Omit<Alert, 'isOpen'> & { duration?: number; href?: string }) => void
  closeAlert: () => void
  dismissToast: (id: string) => void
}

export interface AlertProviderProps {
  children: React.ReactNode
  defaultDurations?: Partial<Record<AlertType, number>>
  maxVisibleToasts?: number
  exitAnimationMs?: number
}

const DEFAULT_TOAST_DURATIONS: Record<AlertType, number> = {
  success: 4000,
  info: 4000,
  warning: 6000,
  error: 8000,
}

const AlertContext = createContext<AlertContextType | undefined>(undefined)

export function AlertProvider({
  children,
  defaultDurations,
  maxVisibleToasts = 5,
  exitAnimationMs = 220,
}: AlertProviderProps) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const counterRef = useRef(0)

  const durations = useMemo(
    () => ({ ...DEFAULT_TOAST_DURATIONS, ...defaultDurations }),
    [defaultDurations],
  )

  const dismissToast = useCallback(
    (id: string) => {
      setToasts((prev) => prev.map((toast) => (toast.id === id ? { ...toast, isClosing: true } : toast)))

      window.setTimeout(() => {
        setToasts((prev) => prev.filter((toast) => toast.id !== id))
      }, exitAnimationMs)
    },
    [exitAnimationMs],
  )

  const showAlert = useCallback(
    (newAlert: Omit<Alert, 'isOpen'> & { duration?: number; href?: string }) => {
      counterRef.current += 1
      const id = `toast-${Date.now()}-${counterRef.current}`
      const duration = newAlert.duration ?? durations[newAlert.type]

      setToasts((prev) => {
        const next: ToastItem = {
          id,
          type: newAlert.type,
          message: newAlert.message,
          title: newAlert.title,
          href: newAlert.href,
          duration,
          isClosing: false,
        }
        return [...prev.slice(-(maxVisibleToasts - 1)), next]
      })
    },
    [durations, maxVisibleToasts],
  )

  const closeAlert = useCallback(() => {
    setToasts((prev) => {
      const latest = prev[prev.length - 1]
      if (!latest) return prev
      return prev.map((toast) => (toast.id === latest.id ? { ...toast, isClosing: true } : toast))
    })

    window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => !toast.isClosing))
    }, exitAnimationMs)
  }, [exitAnimationMs])

  const latestToast = toasts[toasts.length - 1]
  const alert: Alert = latestToast
    ? {
        isOpen: !latestToast.isClosing,
        type: latestToast.type,
        message: latestToast.message,
        title: latestToast.title,
      }
    : {
        isOpen: false,
        type: 'info',
        message: '',
      }

  return (
    <AlertContext.Provider value={{ alert, toasts, showAlert, closeAlert, dismissToast }}>
      {children}
    </AlertContext.Provider>
  )
}

export function useAlert() {
  const context = useContext(AlertContext)
  if (!context) {
    throw new Error('useAlert must be used within AlertProvider')
  }
  return context
}
