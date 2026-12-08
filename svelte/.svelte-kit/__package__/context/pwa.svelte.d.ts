export declare class PWAState {
    isInstallBannerVisible: boolean;
    isIOSInstallOpen: boolean;
    isDesktopInstallOpen: boolean;
    pushPermission: NotificationPermission;
    constructor();
    openIOSInstall: () => void;
    closeIOSInstall: () => void;
    openDesktopInstall: () => void;
    closeDesktopInstall: () => void;
    dismissBanner: () => void;
    syncPushSubscriptionSilently: () => Promise<void>;
}
export declare function providePWAContext(): PWAState;
export declare function usePWA(): PWAState;
