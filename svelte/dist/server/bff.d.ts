import type { Cookies } from '@sveltejs/kit';
import { type CookieNames } from './cookies.js';
export interface TokenPair {
    access: string;
    refresh: string;
    access_expires: number;
    refresh_expires: number;
}
export interface RotationResult {
    pair: TokenPair | null;
    isExplicitUnauthorized: boolean;
    isTransientFailure: boolean;
}
export interface BffEngineConfig {
    cookies: CookieNames;
    getSecret: () => string;
    getBackendUrls: () => string[];
    isProduction: () => boolean;
    problemBaseUrl?: string;
    trustedClientIpHeader?: () => string | undefined;
    fetchImpl?: typeof fetch;
}
export declare function isTokenPair(value: unknown): value is TokenPair;
export declare function sessionBinding(refreshToken?: string): string;
export declare function createBffEngine(config: BffEngineConfig): {
    clearAuthCookies: (cookies: Cookies) => void;
    ensureAccessToken: (cookies: Cookies) => Promise<{
        accessToken?: string;
        refreshToken?: string;
        isUnauthorized: boolean;
    }>;
    login: (request: Request, cookies: Cookies, pathname?: string) => Promise<Response>;
    logout: (request: Request, cookies: Cookies, pathname?: string) => Promise<Response>;
    proxyAuthenticatedRequest: (request: Request, cookies: Cookies, targetPath: string, search?: string, pathname?: string) => Promise<Response>;
    rotate: (refreshToken: string) => Promise<RotationResult>;
    sessionBinding: typeof sessionBinding;
    setAuthCookies: (cookies: Cookies, pair: TokenPair) => void;
    setCsrfCookie: (cookies: Cookies, refreshToken?: string) => void;
    validateCsrf: (request: Request, cookies: Cookies, refreshToken?: string) => boolean;
};
