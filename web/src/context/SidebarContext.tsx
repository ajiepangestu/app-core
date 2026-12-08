'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'

export interface SidebarContextType {
  isCollapsed: boolean
  isHovered: boolean
  toggleCollapse: () => void
  setIsHovered: (hovered: boolean) => void
  isMobileOpen: boolean
  setIsMobileOpen: (open: boolean) => void
}

export interface SidebarProviderProps {
  children: React.ReactNode
  storageKey?: string
  defaultCollapsed?: boolean
}

const SidebarContext = createContext<SidebarContextType>({
  isCollapsed: false,
  isHovered: false,
  toggleCollapse: () => {},
  setIsHovered: () => {},
  isMobileOpen: false,
  setIsMobileOpen: () => {},
})

const DEFAULT_SIDEBAR_STORAGE_KEY = `${(process.env.NEXT_PUBLIC_APP_SLUG || 'app').trim() || 'app'}_sidebar_collapsed`

export const SidebarProvider: React.FC<SidebarProviderProps> = ({
  children,
  storageKey = DEFAULT_SIDEBAR_STORAGE_KEY,
  defaultCollapsed = false,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed)
  const [isHovered, setIsHovered] = useState(false)
  const [isMobileOpen, setIsMobileOpen] = useState(false)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      if (saved !== null) {
        setIsCollapsed(saved === 'true')
      }
    } catch {
      // ignore
    }
  }, [storageKey])

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem(storageKey, String(next))
      } catch {
        // ignore
      }
      return next
    })
  }

  return (
    <SidebarContext.Provider
      value={{
        isCollapsed,
        isHovered,
        toggleCollapse,
        setIsHovered,
        isMobileOpen,
        setIsMobileOpen,
      }}
    >
      {children}
    </SidebarContext.Provider>
  )
}

export const useSidebar = () => useContext(SidebarContext)
