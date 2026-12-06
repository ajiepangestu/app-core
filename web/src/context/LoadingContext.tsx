'use client'

import React, { createContext, useContext, useState } from 'react'

export interface LoadingContextType {
  isLoading: boolean
  showLoading: () => void
  closeLoading: () => void
}

const LoadingContext = createContext<LoadingContextType | undefined>(undefined)

export function LoadingProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(false)

  const showLoading = () => setIsLoading(true)
  const closeLoading = () => setIsLoading(false)

  return <LoadingContext.Provider value={{ isLoading, showLoading, closeLoading }}>{children}</LoadingContext.Provider>
}

export function useLoading() {
  const context = useContext(LoadingContext)
  if (!context) {
    throw new Error('useLoading must be used within LoadingProvider')
  }
  return context
}
