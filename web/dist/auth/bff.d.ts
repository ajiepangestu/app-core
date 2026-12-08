import type { NextRequest } from 'next/server.js';
import { NextResponse } from 'next/server.js';
import type { ProblemResponseOptions } from '../http/problem.js';
import { type SessionCookieNames } from './sessionCookies.js';
export interface BffAuthConfig {
    cookies?: Partial<SessionCookieNames> & {
        USER_INFO_COOKIE?: string;
    };
    csrfHeader?: string;
    devFallbackSecret?: string;
    fallbackBackendUrls?: string[];
    problemResponse: (options: ProblemResponseOptions) => NextResponse;
}
type TokenPair = {
    access: string;
    refresh: string;
    access_expires: number;
    refresh_expires: number;
};
export declare function createBffAuth(config: BffAuthConfig): {
    clearAuthCookies: (response: NextResponse) => void;
    login: (request: NextRequest) => Promise<NextResponse<unknown>>;
    logout: (request: NextRequest) => Promise<NextResponse<unknown>>;
    proxyAuthenticatedRequest: (request: NextRequest, targetPath: string) => Promise<NextResponse<unknown>>;
    sessionBinding: (refreshToken?: string) => string;
    setAuthCookies: (response: NextResponse, pair: TokenPair) => void;
    setCsrfCookie: (response: NextResponse, refreshToken?: string) => void;
    validateCsrf: (request: NextRequest, refreshToken?: string) => boolean;
};
export {};
