import { NextResponse } from 'next/server.js';
import { createHash, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import { createCsrfToken, isSameOriginRequest, verifyCsrfToken } from './csrf.js';
import { CSRF_HEADER, getDefaultSessionCookieNames } from './sessionCookies.js';
function isTokenPair(value) {
    if (!value || typeof value !== 'object')
        return false;
    const pair = value;
    return (typeof pair.access === 'string' &&
        pair.access.length > 0 &&
        typeof pair.refresh === 'string' &&
        pair.refresh.length > 0 &&
        typeof pair.access_expires === 'number' &&
        Number.isFinite(pair.access_expires) &&
        typeof pair.refresh_expires === 'number' &&
        Number.isFinite(pair.refresh_expires));
}
const blockedResponseHeaders = new Set([
    'access-control-allow-credentials',
    'access-control-allow-origin',
    'connection',
    'content-encoding',
    'content-length',
    'set-cookie',
    'transfer-encoding',
]);
export function createBffAuth(config) {
    const defaultCookies = getDefaultSessionCookieNames();
    const ACCESS_TOKEN_COOKIE = config.cookies?.ACCESS_TOKEN_COOKIE ?? defaultCookies.ACCESS_TOKEN_COOKIE;
    const REFRESH_TOKEN_COOKIE = config.cookies?.REFRESH_TOKEN_COOKIE ?? defaultCookies.REFRESH_TOKEN_COOKIE;
    const CSRF_TOKEN_COOKIE = config.cookies?.CSRF_TOKEN_COOKIE ?? defaultCookies.CSRF_TOKEN_COOKIE;
    const USER_INFO_COOKIE = config.cookies?.USER_INFO_COOKIE ?? defaultCookies.USER_INFO_COOKIE;
    const csrfHeader = config.csrfHeader ?? CSRF_HEADER;
    const { problemResponse } = config;
    const blockedRequestHeaders = new Set([
        'authorization',
        'connection',
        'content-length',
        'cookie',
        'host',
        'origin',
        'transfer-encoding',
        'forwarded',
        'x-forwarded-for',
        'x-real-ip',
        csrfHeader.toLowerCase(),
    ]);
    const isProduction = process.env.NODE_ENV === 'production';
    const useSecureCookies = isProduction && process.env.BFF_COOKIE_SECURE !== 'false';
    const slug = (process.env.NEXT_PUBLIC_APP_SLUG || 'app').trim() || 'app';
    const devFallbackSecret = config.devFallbackSecret ?? `${slug}-development-session-secret`;
    function requiredSecret() {
        const secret = process.env.BFF_SESSION_SECRET?.trim();
        if (secret && secret.length >= 32)
            return secret;
        if (isProduction) {
            throw new Error('BFF_SESSION_SECRET must contain at least 32 characters in production');
        }
        return devFallbackSecret;
    }
    let activeBackendBaseUrl = null;
    function getCandidateBackendUrls() {
        const urls = [];
        if (activeBackendBaseUrl)
            urls.push(activeBackendBaseUrl);
        for (const raw of [
            process.env.API_INTERNAL_BASE_URL?.trim(),
            process.env.BACKEND_ORIGIN?.trim(),
            process.env.API_BASE_URL?.trim(),
        ]) {
            if (raw) {
                try {
                    const origin = new URL(raw).origin;
                    if (!urls.includes(origin))
                        urls.push(origin);
                }
                catch { }
            }
        }
        for (const fallback of config.fallbackBackendUrls ?? []) {
            if (!urls.includes(fallback))
                urls.push(fallback);
        }
        return urls;
    }
    async function fetchBackend(path, search, options) {
        if (!path.startsWith('/api/') && !path.startsWith('/media/')) {
            throw new Error('BFF target path is outside the API boundary');
        }
        const candidates = getCandidateBackendUrls();
        let lastError = null;
        for (const baseUrl of candidates) {
            try {
                const response = await fetch(`${baseUrl}${path}${search}`, options);
                activeBackendBaseUrl = baseUrl;
                return response;
            }
            catch (err) {
                lastError = err;
            }
        }
        throw lastError || new Error('Unable to connect to backend API');
    }
    function trustedClientIP(request) {
        try {
            const headerName = process.env.BFF_TRUSTED_CLIENT_IP_HEADER?.trim().toLowerCase();
            const rawValue = headerName ? request.headers.get(headerName)?.trim() : undefined;
            const fallbackValue = rawValue || request.headers.get('x-real-ip')?.trim() || request.headers.get('x-forwarded-for')?.trim();
            const firstIp = fallbackValue?.split(',')[0].trim();
            if (!firstIp || isIP(firstIp) === 0)
                return undefined;
            return firstIp;
        }
        catch {
            return undefined;
        }
    }
    function buildRequestHeaders(request, accessToken) {
        const headers = new Headers();
        request.headers.forEach((value, key) => {
            if (!blockedRequestHeaders.has(key.toLowerCase()))
                headers.set(key, value);
        });
        if (accessToken)
            headers.set('Authorization', `Bearer ${accessToken}`);
        const clientIP = trustedClientIP(request);
        if (clientIP)
            headers.set('X-Forwarded-For', clientIP);
        return headers;
    }
    function buildResponseHeaders(upstream) {
        const headers = new Headers();
        upstream.headers.forEach((value, key) => {
            if (!blockedResponseHeaders.has(key.toLowerCase()))
                headers.set(key, value);
        });
        headers.set('Cache-Control', 'private, no-store');
        return headers;
    }
    function maxAge(expiresAt) {
        return Math.max(0, expiresAt - Math.floor(Date.now() / 1000));
    }
    function authCookieOptions(expiresAt) {
        return {
            httpOnly: true,
            maxAge: maxAge(expiresAt),
            path: '/',
            priority: 'high',
            sameSite: 'lax',
            secure: useSecureCookies,
        };
    }
    function sessionBinding(refreshToken) {
        if (!refreshToken)
            return 'anonymous';
        return createHash('sha256').update(refreshToken).digest('base64url');
    }
    function setCsrfCookie(response, refreshToken) {
        try {
            response.cookies.set(CSRF_TOKEN_COOKIE, createCsrfToken(requiredSecret(), sessionBinding(refreshToken)), {
                httpOnly: false,
                path: '/',
                priority: 'high',
                sameSite: 'lax',
                secure: useSecureCookies,
            });
        }
        catch (err) {
            console.error('Failed to set CSRF cookie:', err);
        }
    }
    function setAuthCookies(response, pair) {
        response.cookies.set(ACCESS_TOKEN_COOKIE, pair.access, authCookieOptions(pair.access_expires));
        response.cookies.set(REFRESH_TOKEN_COOKIE, pair.refresh, authCookieOptions(pair.refresh_expires));
        setCsrfCookie(response, pair.refresh);
    }
    function clearAuthCookies(response) {
        for (const name of [ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE, USER_INFO_COOKIE]) {
            response.cookies.set(name, '', {
                expires: new Date(0),
                httpOnly: name !== USER_INFO_COOKIE,
                path: '/',
                sameSite: 'lax',
                secure: useSecureCookies,
            });
        }
    }
    function validateCsrf(request, refreshToken) {
        const forwardedHost = request.headers.get('x-forwarded-host') || request.headers.get('host');
        const forwardedProto = request.headers.get('x-forwarded-proto');
        if (!isSameOriginRequest(request.url, request.headers.get('origin'), forwardedHost, forwardedProto))
            return false;
        const cookieToken = request.cookies.get(CSRF_TOKEN_COOKIE)?.value ?? '';
        const headerToken = request.headers.get(csrfHeader) ?? '';
        const cookieBytes = Buffer.from(cookieToken);
        const headerBytes = Buffer.from(headerToken);
        if (cookieBytes.length === 0 || cookieBytes.length !== headerBytes.length)
            return false;
        if (!timingSafeEqual(cookieBytes, headerBytes))
            return false;
        return verifyCsrfToken(requiredSecret(), cookieToken, sessionBinding(refreshToken));
    }
    async function requestToken(path, body, accessToken, clientIP) {
        const headers = new Headers({ 'Content-Type': 'application/json' });
        if (accessToken)
            headers.set('Authorization', `Bearer ${accessToken}`);
        if (clientIP)
            headers.set('X-Forwarded-For', clientIP);
        return fetchBackend(path, '', {
            body: JSON.stringify(body),
            cache: 'no-store',
            headers,
            method: 'POST',
            redirect: 'manual',
        });
    }
    const refreshRequests = new Map();
    const recentRotations = new Map();
    const ROTATION_CACHE_TTL_MS = 15_000;
    async function requestRotation(refreshToken) {
        try {
            const response = await requestToken('/api/auth/tokens/refresh', { refresh: refreshToken });
            if (response.status === 409) {
                await new Promise((r) => setTimeout(r, 150));
                const cached = recentRotations.get(sessionBinding(refreshToken));
                if (cached && cached.result.pair)
                    return cached.result;
            }
            if (!response.ok) {
                console.error('requestRotation failed with status:', response.status);
                return {
                    pair: null,
                    isExplicitUnauthorized: response.status === 401,
                    isTransientFailure: response.status !== 401,
                };
            }
            const pair = await response.json();
            if (!isTokenPair(pair)) {
                return { pair: null, isExplicitUnauthorized: false, isTransientFailure: true };
            }
            return { pair, isExplicitUnauthorized: false, isTransientFailure: false };
        }
        catch (err) {
            console.error('Token rotation request failed:', err);
            return { pair: null, isExplicitUnauthorized: false, isTransientFailure: true };
        }
    }
    async function rotate(refreshToken) {
        const key = sessionBinding(refreshToken);
        const cached = recentRotations.get(key);
        if (cached && Date.now() < cached.expiresAt && cached.result.pair)
            return cached.result;
        const pending = refreshRequests.get(key);
        if (pending)
            return pending;
        const rotation = (async () => {
            const res = await requestRotation(refreshToken);
            if (res.pair) {
                recentRotations.set(key, { result: res, expiresAt: Date.now() + ROTATION_CACHE_TTL_MS });
                const now = Date.now();
                for (const [k, v] of recentRotations.entries()) {
                    if (v.expiresAt <= now)
                        recentRotations.delete(k);
                }
            }
            return res;
        })();
        refreshRequests.set(key, rotation);
        try {
            return await rotation;
        }
        finally {
            if (refreshRequests.get(key) === rotation)
                refreshRequests.delete(key);
        }
    }
    async function login(request) {
        if (!validateCsrf(request)) {
            return problemResponse({
                code: 'auth.csrf_failed',
                detail: 'CSRF validation failed.',
                instance: request.nextUrl.pathname,
                status: 403,
                title: 'Access Denied',
                type: 'csrf-validation-failed',
            });
        }
        const credentials = await request.json();
        const upstream = await requestToken('/api/auth/tokens', credentials, undefined, trustedClientIP(request));
        if (!upstream.ok) {
            return new NextResponse(upstream.body, { headers: buildResponseHeaders(upstream), status: upstream.status });
        }
        const pair = await upstream.json();
        if (!isTokenPair(pair)) {
            return problemResponse({
                code: 'bff.invalid_auth_response',
                detail: 'Authentication service returned invalid data.',
                instance: request.nextUrl.pathname,
                status: 502,
                title: 'Bad Gateway',
                type: 'invalid-auth-response',
            });
        }
        const response = new NextResponse(null, { status: 204 });
        setAuthCookies(response, pair);
        return response;
    }
    async function logout(request) {
        let accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
        const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
        if (!validateCsrf(request, refreshToken)) {
            return problemResponse({
                code: 'auth.csrf_failed',
                detail: 'CSRF validation failed.',
                instance: request.nextUrl.pathname,
                status: 403,
                title: 'Access Denied',
                type: 'csrf-validation-failed',
            });
        }
        let revocationFailed = false;
        if (refreshToken) {
            let tokenToRevoke = refreshToken;
            if (!accessToken) {
                const rotated = await rotate(refreshToken);
                if (rotated.pair) {
                    accessToken = rotated.pair.access;
                    tokenToRevoke = rotated.pair.refresh;
                }
            }
            let upstream = await requestToken('/api/auth/tokens/revoke', { refresh: tokenToRevoke }, accessToken);
            if (upstream.status === 401 && accessToken) {
                const rotated = await rotate(refreshToken);
                if (rotated.pair) {
                    upstream = await requestToken('/api/auth/tokens/revoke', { refresh: rotated.pair.refresh }, rotated.pair.access);
                }
            }
            if (!upstream.ok)
                revocationFailed = true;
        }
        const response = revocationFailed
            ? problemResponse({
                code: 'bff.session_revocation_failed',
                detail: 'Session revocation failed.',
                instance: request.nextUrl.pathname,
                status: 502,
                title: 'Bad Gateway',
                type: 'session-revocation-failed',
            })
            : new NextResponse(null, { status: 204 });
        clearAuthCookies(response);
        setCsrfCookie(response);
        return response;
    }
    async function proxyAuthenticatedRequest(request, targetPath) {
        const body = ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer();
        let accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
        let refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
        const send = (token) => fetchBackend(targetPath, request.nextUrl.search, {
            body,
            cache: 'no-store',
            headers: buildRequestHeaders(request, token),
            method: request.method,
            redirect: 'manual',
        });
        let upstream;
        try {
            upstream = await send(accessToken);
        }
        catch (err) {
            console.error('BFF fetchBackend error:', err);
            return problemResponse({
                code: 'bff.backend_unavailable',
                detail: 'Backend service is temporarily unavailable.',
                instance: request.nextUrl.pathname,
                status: 502,
                title: 'Bad Gateway',
                type: 'backend-unavailable',
            });
        }
        let rotationResult = null;
        if (upstream.status === 401 && refreshToken) {
            rotationResult = await rotate(refreshToken);
            if (rotationResult.pair) {
                accessToken = rotationResult.pair.access;
                refreshToken = rotationResult.pair.refresh;
                try {
                    upstream = await send(accessToken);
                }
                catch (err) {
                    console.error('BFF fetchBackend after rotation error:', err);
                }
            }
        }
        if (rotationResult?.isTransientFailure) {
            return problemResponse({
                code: 'bff.session_refresh_unavailable',
                detail: 'Session refresh is temporarily unavailable.',
                instance: request.nextUrl.pathname,
                status: 503,
                title: 'Service Unavailable',
                type: 'session-refresh-unavailable',
            });
        }
        const response = new NextResponse(upstream.status === 204 ? null : upstream.body, {
            headers: buildResponseHeaders(upstream),
            status: upstream.status,
        });
        if (rotationResult?.pair) {
            setAuthCookies(response, rotationResult.pair);
        }
        else if (upstream.status === 401 && (!refreshToken || rotationResult?.isExplicitUnauthorized)) {
            clearAuthCookies(response);
            setCsrfCookie(response);
        }
        return response;
    }
    return {
        clearAuthCookies,
        login,
        logout,
        proxyAuthenticatedRequest,
        sessionBinding,
        setAuthCookies,
        setCsrfCookie,
        validateCsrf,
    };
}
