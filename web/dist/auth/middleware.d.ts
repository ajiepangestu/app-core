import { NextResponse, type NextRequest } from 'next/server.js';
export interface AuthMiddlewareOptions {
    accessTokenCookie?: string;
    refreshTokenCookie?: string;
    publicRoutes?: string[];
    defaultAuthenticatedRoute?: string;
    connectSrc?: string[];
    imgSrc?: string[];
}
export declare const AUTH_MIDDLEWARE_MATCHER: string[];
export declare function createAuthMiddleware(options?: AuthMiddlewareOptions): (request: NextRequest) => NextResponse<unknown>;
