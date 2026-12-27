'use client'

import React from 'react'
import { TabItem, TabNavigationDesktop } from './tabs/TabNavigationDesktop.js'
import { TabNavigationMobileDropdown } from './tabs/TabNavigationMobile.js'

export type { TabItem }
export { TabNavigationDesktop, TabNavigationMobileDropdown }

export interface TabNavigationProps<T extends string = string> {
  tabs: readonly TabItem<T>[]
  activeTab: T
  onTabChange: (id: T) => void
  tabCounts?: Record<string, number>
  tabPulse?: Set<string>
  ariaLabel?: string
  mobileMode?: 'scroll' | 'dropdown'
  size?: 'sm' | 'md'
  className?: string
}

export function TabNavigation<T extends string = string>({
  tabs,
  activeTab,
  onTabChange,
  tabCounts = {},
  tabPulse = new Set<string>(),
  ariaLabel = 'Tab Navigation',
  mobileMode = 'dropdown',
  size = 'md',
  className = 'mb-2',
}: TabNavigationProps<T>) {
  return (
    <div className={className}>
      {mobileMode === 'dropdown' && (
        <TabNavigationMobileDropdown
          tabs={tabs}
          activeTab={activeTab}
          onTabChange={onTabChange}
          tabCounts={tabCounts}
          tabPulse={tabPulse}
        />
      )}

      <div className={mobileMode === 'dropdown' ? 'hidden md:inline-flex' : 'inline-flex'}>
        <TabNavigationDesktop
          tabs={tabs}
          activeTab={activeTab}
          onTabChange={onTabChange}
          tabCounts={tabCounts}
          tabPulse={tabPulse}
          ariaLabel={ariaLabel}
          size={size}
        />
      </div>
    </div>
  )
}

export default TabNavigation
