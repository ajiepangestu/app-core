import { getContext, setContext } from 'svelte';
const PWA_CONTEXT_KEY = Symbol('svelte-core:pwa');
export class PWAState {
    isInstallBannerVisible = $state(false);
    isIOSInstallOpen = $state(false);
    isDesktopInstallOpen = $state(false);
    pushPermission = $state('default');
    constructor() {
        if (typeof Notification !== 'undefined') {
            this.pushPermission = Notification.permission;
        }
    }
    openIOSInstall = () => {
        this.isIOSInstallOpen = true;
    };
    closeIOSInstall = () => {
        this.isIOSInstallOpen = false;
    };
    openDesktopInstall = () => {
        this.isDesktopInstallOpen = true;
    };
    closeDesktopInstall = () => {
        this.isDesktopInstallOpen = false;
    };
    dismissBanner = () => {
        this.isInstallBannerVisible = false;
    };
    syncPushSubscriptionSilently = async () => {
        if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('Notification' in window))
            return;
        this.pushPermission = Notification.permission;
    };
}
export function providePWAContext() {
    return setContext(PWA_CONTEXT_KEY, new PWAState());
}
export function usePWA() {
    return getContext(PWA_CONTEXT_KEY);
}
