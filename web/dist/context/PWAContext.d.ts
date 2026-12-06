import React from 'react';
export interface PushDeviceMetadata {
    deviceId: string;
    deviceType: string;
    deviceName: string;
    browser: string;
    os: string;
    userAgent: string;
}
export interface PushSubscriptionPayload {
    endpoint: string;
    keys: {
        p256dh: string;
        auth: string;
    };
    device_id: string;
    device_type: string;
    device_name: string;
    browser: string;
    os: string;
    user_agent: string;
}
export interface PWAContextType {
    isInstallable: boolean;
    isInstalled: boolean;
    isIOS: boolean;
    showIOSInstallGuide: boolean;
    setShowIOSInstallGuide: (show: boolean) => void;
    showDesktopInstallGuide: boolean;
    setShowDesktopInstallGuide: (show: boolean) => void;
    installApp: () => Promise<void>;
    subscribeToPush: () => Promise<void>;
    syncPushSubscriptionSilently: () => Promise<void>;
    unsubscribeFromPush: () => Promise<void>;
    isSubscribed: boolean;
    permission: NotificationPermission | 'unsupported';
    showPermissionPrompt: boolean;
    dismissPermissionPrompt: () => void;
}
export interface PWAProviderProps {
    children: React.ReactNode;
    vapidPublicKey?: string;
    bannerDismissedKey?: string;
    deferredPromptWindowKey?: string;
    swPath?: string;
    getDeviceMetadata: () => PushDeviceMetadata;
    onRegisterSubscription: (payload: PushSubscriptionPayload) => Promise<void>;
    onUnregisterSubscription: (endpoint: string) => Promise<void>;
}
export declare function PWAProvider({ children, vapidPublicKey, bannerDismissedKey, deferredPromptWindowKey, swPath, getDeviceMetadata, onRegisterSubscription, onUnregisterSubscription, }: PWAProviderProps): React.JSX.Element;
export declare function usePWA(): PWAContextType;
