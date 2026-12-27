import type { TabItem } from './TabNavigationDesktop.js';
export declare function TabNavigationMobileDropdown<T extends string = string>({ tabs, activeTab, onTabChange, tabCounts, tabPulse, }: {
    tabs: readonly TabItem<T>[];
    activeTab: T;
    onTabChange: (id: T) => void;
    tabCounts?: Record<string, number>;
    tabPulse?: Set<string>;
}): import("react").JSX.Element;
