import { NextResponse, type NextRequest } from 'next/server.js';
export interface AuthProxyOptions {
    accessTokenCookie?: string;
    refreshTokenCookie?: string;
    publicRoutes?: string[];
    defaultAuthenticatedRoute?: string;
    connectSrc?: string[];
    imgSrc?: string[];
}
export declare const AUTH_PROXY_MATCHER: string[];
export declare function createAuthProxy(options?: AuthProxyOptions): (request: NextRequest) => NextResponse<unknown>;
