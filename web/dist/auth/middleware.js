import { NextResponse } from 'next/server.js';
import { getDefaultSessionCookieNames } from './sessionCookies.js';
export const AUTH_MIDDLEWARE_MATCHER = [
    '/((?!api|_next/static|_next/image|favicon.ico|manifest\\.json|sw\\.js|.*\\.(?:svg|png|jpg|jpeg|webp|gif|ico|txt|mp4|webm)).*)',
];
export function createAuthMiddleware(options = {}) {
    const defaults = getDefaultSessionCookieNames();
    const accessTokenCookie = options.accessTokenCookie ?? defaults.ACCESS_TOKEN_COOKIE;
    const refreshTokenCookie = options.refreshTokenCookie ?? defaults.REFRESH_TOKEN_COOKIE;
    const publicRoutes = options.publicRoutes ?? ['/signin', '/signout'];
    const defaultAuthenticatedRoute = options.defaultAuthenticatedRoute ?? '/dashboard';
    const connectSrc = options.connectSrc ?? ["'self'", 'https://*.tile.openstreetmap.org', 'https://tile.openstreetmap.org'];
    const imgSrc = options.imgSrc ?? [
        "'self'",
        'data:',
        'blob:',
        'https://*.tile.openstreetmap.org',
        'https://tile.openstreetmap.org',
    ];
    return function middleware(request) {
        if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
            return new NextResponse('Method Not Allowed', { status: 405 });
        }
        const nextActionHeader = request.headers.get('next-action');
        if (nextActionHeader) {
            const isValidServerActionId = /^[a-f0-9]{40,64}(#[a-zA-Z0-9_$]+)?$/.test(nextActionHeader);
            if (!isValidServerActionId) {
                return new NextResponse('Invalid or missing server action ID', { status: 400 });
            }
        }
        const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
        const scriptSources = ["'self'", "'unsafe-inline'", "'unsafe-eval'"];
        const cspHeader = [
            "default-src 'self'",
            "base-uri 'self'",
            "form-action 'self'",
            "frame-ancestors 'none'",
            "frame-src 'none'",
            "object-src 'none'",
            `script-src ${scriptSources.join(' ')}`,
            "script-src-attr 'none'",
            "style-src 'self' 'unsafe-inline'",
            `connect-src ${connectSrc.join(' ')}`,
            `img-src ${imgSrc.join(' ')}`,
            "font-src 'self' data:",
            "manifest-src 'self'",
            "media-src 'self' blob:",
            "worker-src 'self' blob:",
        ].join('; ');
        const requestHeaders = new Headers(request.headers);
        requestHeaders.set('x-nonce', nonce);
        requestHeaders.set('Content-Security-Policy', cspHeader);
        const accessToken = request.cookies.get(accessTokenCookie)?.value;
        const refreshToken = request.cookies.get(refreshTokenCookie)?.value;
        const { pathname } = request.nextUrl;
        let response;
        if (accessToken && pathname === '/signin') {
            response = NextResponse.redirect(new URL(defaultAuthenticatedRoute, request.url));
        }
        else if (publicRoutes.includes(pathname)) {
            response = NextResponse.next({ request: { headers: requestHeaders } });
        }
        else if (!accessToken && !refreshToken) {
            const loginUrl = new URL('/signin', request.url);
            loginUrl.searchParams.set('redirect', pathname);
            response = NextResponse.redirect(loginUrl);
        }
        else if (pathname === '/') {
            response = NextResponse.redirect(new URL(defaultAuthenticatedRoute, request.url));
        }
        else {
            response = NextResponse.next({ request: { headers: requestHeaders } });
        }
        response.headers.set('Content-Security-Policy', cspHeader);
        return response;
    };
}
export const createAuthProxy = createAuthMiddleware;
export const AUTH_PROXY_MATCHER = AUTH_MIDDLEWARE_MATCHER;
