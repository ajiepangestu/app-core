'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { TabNavigationDesktop } from './tabs/TabNavigationDesktop.js';
import { TabNavigationMobileDropdown } from './tabs/TabNavigationMobile.js';
export { TabNavigationDesktop, TabNavigationMobileDropdown };
export function TabNavigation({ tabs, activeTab, onTabChange, tabCounts = {}, tabPulse = new Set(), ariaLabel = 'Tab Navigation', mobileMode = 'dropdown', size = 'md', className = 'mb-2', }) {
    return (_jsxs("div", { className: className, children: [mobileMode === 'dropdown' && (_jsx(TabNavigationMobileDropdown, { tabs: tabs, activeTab: activeTab, onTabChange: onTabChange, tabCounts: tabCounts, tabPulse: tabPulse })), _jsx("div", { className: mobileMode === 'dropdown' ? 'hidden md:inline-flex' : 'inline-flex', children: _jsx(TabNavigationDesktop, { tabs: tabs, activeTab: activeTab, onTabChange: onTabChange, tabCounts: tabCounts, tabPulse: tabPulse, ariaLabel: ariaLabel, size: size }) })] }));
}
export default TabNavigation;
