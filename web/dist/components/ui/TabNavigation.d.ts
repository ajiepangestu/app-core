import React from 'react';
import { TabItem, TabNavigationDesktop } from './tabs/TabNavigationDesktop.js';
import { TabNavigationMobileDropdown } from './tabs/TabNavigationMobile.js';
export type { TabItem };
export { TabNavigationDesktop, TabNavigationMobileDropdown };
export interface TabNavigationProps<T extends string = string> {
    tabs: readonly TabItem<T>[];
    activeTab: T;
    onTabChange: (id: T) => void;
    tabCounts?: Record<string, number>;
    tabPulse?: Set<string>;
    ariaLabel?: string;
    mobileMode?: 'scroll' | 'dropdown';
    size?: 'sm' | 'md';
    className?: string;
}
export declare function TabNavigation<T extends string = string>({ tabs, activeTab, onTabChange, tabCounts, tabPulse, ariaLabel, mobileMode, size, className, }: TabNavigationProps<T>): React.JSX.Element;
export default TabNavigation;
