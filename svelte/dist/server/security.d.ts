import type { Handle } from '@sveltejs/kit/hooks';
export interface SecurityHeaderOptions {
    isDevelopment: boolean;
}
export interface SecurityHeaderEntry {
    key: string;
    value: string;
}
export declare function createSecurityHeaders({ isDevelopment }: SecurityHeaderOptions): SecurityHeaderEntry[];
export declare function createSecurityHandle(options: SecurityHeaderOptions): Handle;
export declare function createMethodGuardHandle(options?: {
    allowApiPrefix?: string;
}): Handle;
