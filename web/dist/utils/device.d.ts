export interface DeviceMetadata {
    deviceId: string;
    deviceType: 'mobile' | 'tablet' | 'desktop';
    deviceName: string;
    browser: string;
    os: string;
    userAgent: string;
}
export declare function getDeviceMetadata(storageKey?: string): DeviceMetadata;
