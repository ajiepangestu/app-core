import React from 'react';
export interface TabItem<T extends string = string> {
    id: T;
    label: string | React.ReactNode;
    textLabel?: string;
    icon: React.ComponentType<{
        className?: string;
    }>;
}
export declare function TabNavigationDesktop<T extends string = string>({ tabs, activeTab, onTabChange, tabCounts, tabPulse, ariaLabel, size, }: {
    tabs: readonly TabItem<T>[];
    activeTab: T;
    onTabChange: (id: T) => void;
    tabCounts?: Record<string, number>;
    tabPulse?: Set<string>;
    ariaLabel?: string;
    size?: 'sm' | 'md';
}): React.JSX.Element;
