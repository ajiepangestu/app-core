'use client'

import React, { useEffect, useRef, useState } from 'react'

export interface TabItem<T extends string = string> {
  id: T
  label: string | React.ReactNode
  textLabel?: string
  icon: React.ComponentType<{ className?: string }>
}

interface SliderRect {
  left: number
  width: number
}

interface CachedSliderState {
  rect: SliderRect
  activeTab: string
  pathname: string
  unmountedAt: number
}

const REMOUNT_ANIMATION_WINDOW_MS = 1000
const sliderStateCache = new Map<string, CachedSliderState>()

function getInitialSliderRect(cacheKey: string, activeTab: string): SliderRect | null {
  if (typeof window === 'undefined') return null
  const cached = sliderStateCache.get(cacheKey)
  if (!cached) return null
  const isSameCommitOrRecentRemount =
    cached.unmountedAt === 0 || Date.now() - cached.unmountedAt < REMOUNT_ANIMATION_WINDOW_MS
  const isRecentSameRouteRemount =
    cached.pathname === window.location.pathname && cached.activeTab !== activeTab && isSameCommitOrRecentRemount
  return isRecentSameRouteRemount ? cached.rect : null
}

export function TabNavigationDesktop<T extends string = string>({
  tabs,
  activeTab,
  onTabChange,
  tabCounts = {},
  tabPulse = new Set<string>(),
  ariaLabel = 'Tab Navigation',
  size = 'md',
}: {
  tabs: readonly TabItem<T>[]
  activeTab: T
  onTabChange: (id: T) => void
  tabCounts?: Record<string, number>
  tabPulse?: Set<string>
  ariaLabel?: string
  size?: 'sm' | 'md'
}) {
  const cacheKey = `${ariaLabel}::${tabs.map((t) => t.id).join('|')}`
  const [sliderStyle, setSliderStyle] = useState<SliderRect | null>(() => getInitialSliderRect(cacheKey, activeTab))
  const pendingCacheSlideRef = useRef<boolean>(sliderStyle !== null)
  const tabsRef = useRef<Record<string, HTMLButtonElement | null>>({})

  const serializedTabCounts = JSON.stringify(tabCounts)

  useEffect(() => {
    const updateSlider = () => {
      const activeEl = tabsRef.current[activeTab]
      if (activeEl && activeEl.offsetWidth > 0) {
        const nextRect = { left: activeEl.offsetLeft, width: activeEl.offsetWidth }
        setSliderStyle((prev) =>
          prev && prev.left === nextRect.left && prev.width === nextRect.width ? prev : nextRect,
        )
        if (typeof window !== 'undefined') {
          sliderStateCache.set(cacheKey, {
            rect: nextRect,
            activeTab,
            pathname: window.location.pathname,
            unmountedAt: 0,
          })
        }
      }
    }

    let raf1 = 0
    let raf2 = 0
    if (pendingCacheSlideRef.current) {
      pendingCacheSlideRef.current = false
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(updateSlider)
      })
    } else {
      updateSlider()
    }

    const timer = setTimeout(updateSlider, 50)
    window.addEventListener('resize', updateSlider)
    return () => {
      if (raf1) cancelAnimationFrame(raf1)
      if (raf2) cancelAnimationFrame(raf2)
      clearTimeout(timer)
      window.removeEventListener('resize', updateSlider)
    }
  }, [activeTab, tabs.length, serializedTabCounts, cacheKey])

  useEffect(() => {
    return () => {
      const cached = sliderStateCache.get(cacheKey)
      if (cached) {
        cached.unmountedAt = Date.now()
      }
    }
  }, [cacheKey])

  return (
    <div className="bg-gray-100 p-1 rounded-lg dark:bg-gray-800 w-fit relative max-w-full overflow-x-auto scrollbar-none">
      <nav className="flex items-center gap-0.5 relative z-10" aria-label={ariaLabel}>
        {sliderStyle && (
          <div
            className="absolute top-0 bottom-0 bg-white rounded-md shadow-sm transition-all duration-350 ease-out dark:bg-gray-900 pointer-events-none"
            style={{ left: `${sliderStyle.left}px`, width: `${sliderStyle.width}px` }}
          />
        )}
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          const count = tabCounts[tab.id]
          const shouldPulse = tabPulse.has(tab.id) && count !== undefined && count > 0
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabsRef.current[tab.id] = el
              }}
              onClick={() => onTabChange(tab.id)}
              type="button"
              className={`group relative z-10 flex shrink-0 whitespace-nowrap items-center gap-1.5 ${size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'} font-semibold rounded-md transition-all duration-200 cursor-pointer focus:outline-none ${
                isActive
                  ? 'text-brand-600 dark:text-brand-400'
                  : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
              }`}
            >
              <Icon
                className={`h-3.5 w-3.5 transition-all duration-200 ${
                  isActive ? 'scale-110 text-brand-500' : 'group-hover:scale-105 text-gray-400'
                }`}
              />
              <span>{tab.label}</span>
              {count !== undefined && (
                <span className="relative inline-flex items-center justify-center">
                  {shouldPulse && (
                    <span
                      className="absolute inset-0 rounded-full animate-ping opacity-60 bg-warning-400 dark:bg-warning-500"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={`relative inline-flex items-center justify-center px-1.5 py-0.5 rounded-full text-[9px] font-bold ${
                      shouldPulse
                        ? 'bg-warning-100 text-warning-800 dark:bg-warning-900/40 dark:text-warning-300'
                        : isActive
                          ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-400'
                          : 'bg-gray-200/60 text-gray-600 dark:bg-gray-700/60 dark:text-gray-400'
                    }`}
                  >
                    {count}
                  </span>
                </span>
              )}
            </button>
          )
        })}
      </nav>
    </div>
  )
}
