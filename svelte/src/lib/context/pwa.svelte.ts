import { getContext, setContext } from 'svelte'

const PWA_CONTEXT_KEY = Symbol('svelte-core:pwa')

export class PWAState {
  isInstallBannerVisible = $state(false)
  isIOSInstallOpen = $state(false)
  isDesktopInstallOpen = $state(false)
  pushPermission = $state<NotificationPermission>('default')

  constructor() {
    if (typeof Notification !== 'undefined') {
      this.pushPermission = Notification.permission
    }
  }

  openIOSInstall = (): void => {
    this.isIOSInstallOpen = true
  }

  closeIOSInstall = (): void => {
    this.isIOSInstallOpen = false
  }

  openDesktopInstall = (): void => {
    this.isDesktopInstallOpen = true
  }

  closeDesktopInstall = (): void => {
    this.isDesktopInstallOpen = false
  }

  dismissBanner = (): void => {
    this.isInstallBannerVisible = false
  }

  syncPushSubscriptionSilently = async (): Promise<void> => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('Notification' in window)) return
    this.pushPermission = Notification.permission
  }
}

export function providePWAContext(): PWAState {
  return setContext(PWA_CONTEXT_KEY, new PWAState())
}

export function usePWA(): PWAState {
  return getContext<PWAState>(PWA_CONTEXT_KEY)
}
