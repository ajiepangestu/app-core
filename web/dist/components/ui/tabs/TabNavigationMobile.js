'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
export function TabNavigationMobileDropdown({ tabs, activeTab, onTabChange, tabCounts = {}, tabPulse = new Set(), }) {
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);
    useEffect(() => {
        const handleClickOutside = (event) => {
            const target = ('touches' in event ? (event.touches[0]?.target ?? event.target) : event.target);
            if (!target)
                return;
            if (!document.body.contains(target))
                return;
            if (dropdownRef.current && !dropdownRef.current.contains(target)) {
                setIsDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('touchstart', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('touchstart', handleClickOutside);
        };
    }, []);
    const activeTabItem = tabs.find((t) => t.id === activeTab) || tabs[0];
    const ActiveIcon = activeTabItem?.icon;
    const activeCount = tabCounts[activeTab];
    const activeShouldPulse = tabPulse.has(activeTab) && activeCount !== undefined && activeCount > 0;
    return (_jsxs("div", { className: "relative md:hidden", ref: dropdownRef, children: [_jsxs("button", { type: "button", onClick: () => setIsDropdownOpen((prev) => !prev), className: "flex h-[30px] w-full items-center justify-between rounded-lg border border-gray-300 bg-white px-2.5 text-[11px] font-semibold text-gray-800 transition-all focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100", children: [_jsxs("span", { className: "flex items-center gap-1.5 text-gray-800 dark:text-gray-100", children: [ActiveIcon && _jsx(ActiveIcon, { className: "h-3.5 w-3.5 text-brand-500" }), _jsx("span", { children: activeTabItem?.textLabel || activeTabItem?.label }), activeCount !== undefined && (_jsxs("span", { className: "relative inline-flex items-center justify-center", children: [activeShouldPulse && (_jsx("span", { className: "absolute inset-0 rounded-full animate-ping opacity-60 bg-warning-400 dark:bg-warning-500", "aria-hidden": "true" })), _jsx("span", { className: `relative inline-flex items-center justify-center px-1.5 py-0.2 rounded-full text-[9px] font-bold leading-none ${activeShouldPulse
                                            ? 'bg-warning-100 text-warning-800 dark:bg-warning-900/40 dark:text-warning-300'
                                            : 'bg-brand-50 text-brand-700 dark:bg-brand-900/20 dark:text-brand-400'}`, children: activeCount })] }))] }), _jsx("svg", { className: `h-3.5 w-3.5 text-gray-500 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`, fill: "none", viewBox: "0 0 24 24", stroke: "currentColor", strokeWidth: "2", children: _jsx("path", { strokeLinecap: "round", strokeLinejoin: "round", d: "M19 9l-7 7-7-7" }) })] }), isDropdownOpen && (_jsx("div", { className: "animate-menu-dropdown absolute left-0 right-0 z-50 mt-1 rounded-lg border border-gray-200 bg-white p-0.5 shadow-lg dark:border-gray-800 dark:bg-gray-900", children: _jsx("div", { className: "flex flex-col gap-0.5", children: tabs.map((tab) => {
                        const isActive = activeTab === tab.id;
                        const TabIcon = tab.icon;
                        const count = tabCounts[tab.id];
                        const shouldPulse = tabPulse.has(tab.id) && count !== undefined && count > 0;
                        return (_jsxs("button", { onClick: () => {
                                onTabChange(tab.id);
                                setIsDropdownOpen(false);
                            }, type: "button", className: `flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-all ${isActive
                                ? 'bg-brand-50 text-brand-600 dark:bg-brand-900/20 dark:text-brand-400'
                                : 'text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800'}`, children: [_jsxs("span", { className: "flex items-center gap-2", children: [_jsx(TabIcon, { className: `h-3.5 w-3.5 ${isActive ? 'text-brand-500' : 'text-gray-400'}` }), _jsx("span", { children: tab.textLabel || tab.label })] }), count !== undefined && (_jsxs("span", { className: "relative inline-flex items-center justify-center", children: [shouldPulse && (_jsx("span", { className: "absolute inset-0 rounded-full animate-ping opacity-60 bg-warning-400 dark:bg-warning-500", "aria-hidden": "true" })), _jsx("span", { className: `relative inline-flex items-center justify-center px-1.5 py-0.2 rounded-full text-[9px] font-bold leading-none ${shouldPulse
                                                ? 'bg-warning-100 text-warning-800 dark:bg-warning-900/40 dark:text-warning-300'
                                                : isActive
                                                    ? 'bg-brand-100 text-brand-800 dark:bg-brand-900/40 dark:text-brand-400'
                                                    : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'}`, children: count })] }))] }, tab.id));
                    }) }) }))] }));
}
