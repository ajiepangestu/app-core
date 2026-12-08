export declare class SidebarState {
    isExpanded: boolean;
    isMobileOpen: boolean;
    isHovered: boolean;
    activeItem: string | null;
    openSubmenu: string | null;
    toggleSidebar: () => void;
    toggleMobileSidebar: () => void;
    closeMobileSidebar: () => void;
    setHovered: (value: boolean) => void;
    toggleSubmenu: (item: string) => void;
}
export declare function provideSidebarContext(): SidebarState;
export declare function useSidebar(): SidebarState;
