import { getContext, setContext } from 'svelte'

const SIDEBAR_CONTEXT_KEY = Symbol('svelte-core:sidebar')

export class SidebarState {
  isExpanded = $state(true)
  isMobileOpen = $state(false)
  isHovered = $state(false)
  activeItem = $state<string | null>(null)
  openSubmenu = $state<string | null>(null)

  toggleSidebar = (): void => {
    this.isExpanded = !this.isExpanded
  }

  toggleMobileSidebar = (): void => {
    this.isMobileOpen = !this.isMobileOpen
  }

  closeMobileSidebar = (): void => {
    this.isMobileOpen = false
  }

  setHovered = (value: boolean): void => {
    this.isHovered = value
  }

  toggleSubmenu = (item: string): void => {
    this.openSubmenu = this.openSubmenu === item ? null : item
  }
}

export function provideSidebarContext(): SidebarState {
  return setContext(SIDEBAR_CONTEXT_KEY, new SidebarState())
}

export function useSidebar(): SidebarState {
  return getContext<SidebarState>(SIDEBAR_CONTEXT_KEY)
}
