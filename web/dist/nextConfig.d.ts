import type { NextConfig } from 'next';
export interface SecurityHeaderOptions {
    isDevelopment: boolean;
    permissionsPolicy?: string;
}
export declare function createSecurityHeaders({ isDevelopment, permissionsPolicy, }: SecurityHeaderOptions): {
    key: string;
    value: string;
}[];
export interface AppNextConfigOptions {
    featurePackages?: string[];
    remoteImageHosts?: Array<{
        protocol: 'http' | 'https';
        hostname: string;
    }>;
    permissionsPolicy?: string;
    reactCompiler?: boolean;
}
export declare function createAppNextConfig(options?: AppNextConfigOptions): NextConfig;
