import { getContext, setContext } from 'svelte';
const SIDEBAR_CONTEXT_KEY = Symbol('svelte-core:sidebar');
export class SidebarState {
    isExpanded = $state(true);
    isMobileOpen = $state(false);
    isHovered = $state(false);
    activeItem = $state(null);
    openSubmenu = $state(null);
    toggleSidebar = () => {
        this.isExpanded = !this.isExpanded;
    };
    toggleMobileSidebar = () => {
        this.isMobileOpen = !this.isMobileOpen;
    };
    closeMobileSidebar = () => {
        this.isMobileOpen = false;
    };
    setHovered = (value) => {
        this.isHovered = value;
    };
    toggleSubmenu = (item) => {
        this.openSubmenu = this.openSubmenu === item ? null : item;
    };
}
export function provideSidebarContext() {
    return setContext(SIDEBAR_CONTEXT_KEY, new SidebarState());
}
export function useSidebar() {
    return getContext(SIDEBAR_CONTEXT_KEY);
}
