import React from 'react';
export interface SidebarContextType {
    isCollapsed: boolean;
    isHovered: boolean;
    toggleCollapse: () => void;
    setIsHovered: (hovered: boolean) => void;
    isMobileOpen: boolean;
    setIsMobileOpen: (open: boolean) => void;
}
export interface SidebarProviderProps {
    children: React.ReactNode;
    storageKey?: string;
    defaultCollapsed?: boolean;
}
export declare const SidebarProvider: React.FC<SidebarProviderProps>;
export declare const useSidebar: () => SidebarContextType;
