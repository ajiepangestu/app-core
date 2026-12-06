'use client';
import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useContext, useEffect, useState } from 'react';
const SidebarContext = createContext({
    isCollapsed: false,
    isHovered: false,
    toggleCollapse: () => { },
    setIsHovered: () => { },
    isMobileOpen: false,
    setIsMobileOpen: () => { },
});
export const SidebarProvider = ({ children, storageKey = 'app_sidebar_collapsed', defaultCollapsed = false, }) => {
    const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed);
    const [isHovered, setIsHovered] = useState(false);
    const [isMobileOpen, setIsMobileOpen] = useState(false);
    useEffect(() => {
        try {
            const saved = localStorage.getItem(storageKey);
            if (saved !== null) {
                setIsCollapsed(saved === 'true');
            }
        }
        catch {
            // ignore
        }
    }, [storageKey]);
    const toggleCollapse = () => {
        setIsCollapsed((prev) => {
            const next = !prev;
            try {
                localStorage.setItem(storageKey, String(next));
            }
            catch {
                // ignore
            }
            return next;
        });
    };
    return (_jsx(SidebarContext.Provider, { value: {
            isCollapsed,
            isHovered,
            toggleCollapse,
            setIsHovered,
            isMobileOpen,
            setIsMobileOpen,
        }, children: children }));
};
export const useSidebar = () => useContext(SidebarContext);
