import type { NextRequest } from 'next/server.js';
import type { NextResponse } from 'next/server.js';
import type { ProblemResponseOptions } from '../http/problem.js';
export interface BffRouteDependencies {
    bff: {
        clearAuthCookies: (response: NextResponse) => void;
        login: (request: NextRequest) => Promise<NextResponse>;
        logout: (request: NextRequest) => Promise<NextResponse>;
        proxyAuthenticatedRequest: (request: NextRequest, targetPath: string) => Promise<NextResponse>;
        setCsrfCookie: (response: NextResponse, refreshToken?: string) => void;
        validateCsrf: (request: NextRequest, refreshToken?: string) => boolean;
    };
    cookies: {
        REFRESH_TOKEN_COOKIE: string;
        USER_INFO_COOKIE?: string;
    };
    problemResponse: (options: ProblemResponseOptions) => NextResponse;
}
type PathRouteContext = {
    params: Promise<{
        path: string[];
    }>;
};
export declare function createApiProxyHandlers(deps: BffRouteDependencies): {
    GET: (request: NextRequest, context: PathRouteContext) => Promise<NextResponse<unknown>>;
    POST: (request: NextRequest, context: PathRouteContext) => Promise<NextResponse<unknown>>;
    PUT: (request: NextRequest, context: PathRouteContext) => Promise<NextResponse<unknown>>;
    PATCH: (request: NextRequest, context: PathRouteContext) => Promise<NextResponse<unknown>>;
    DELETE: (request: NextRequest, context: PathRouteContext) => Promise<NextResponse<unknown>>;
};
export declare function createMediaProxyHandler(deps: Pick<BffRouteDependencies, 'bff' | 'problemResponse'>): (request: NextRequest, context: PathRouteContext) => Promise<NextResponse<unknown>>;
export declare function createSessionRouteHandlers(deps: BffRouteDependencies): {
    GET: (request: NextRequest) => Promise<NextResponse<unknown>>;
    POST: (request: NextRequest) => Promise<NextResponse<unknown>>;
    DELETE: (request: NextRequest) => Promise<NextResponse<unknown>>;
};
export {};
