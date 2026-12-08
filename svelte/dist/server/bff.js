import { createCsrfToken, isSameOriginRequest, verifyCsrfToken } from '@ajiepangestu/web-core/auth/csrf';
import { createProblemPayload, PROBLEM_HEADERS } from '@ajiepangestu/web-core/http/problem';
import { createHash, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import { CSRF_HEADER, maxAgeFromExpiresAt } from './cookies.js';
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
    CSRF_HEADER.toLowerCase(),
]);
const blockedResponseHeaders = new Set(['connection', 'content-encoding', 'content-length', 'transfer-encoding']);
export function isTokenPair(value) {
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
export function sessionBinding(refreshToken) {
    if (!refreshToken)
        return 'anonymous';
    return createHash('sha256').update(refreshToken).digest('base64url');
}
export function createBffEngine(config) {
    const fetchFn = config.fetchImpl ?? fetch;
    const problemBaseUrl = config.problemBaseUrl ?? 'https://errors.local/problems';
    const refreshRequests = new Map();
    const recentRotations = new Map();
    const ROTATION_CACHE_TTL_MS = 15_000;
    function problemResponse(options) {
        const payload = createProblemPayload(problemBaseUrl, options);
        return new Response(JSON.stringify(payload), {
            status: options.status,
            headers: PROBLEM_HEADERS,
        });
    }
    function trustedClientIP(request) {
        const headerName = config.trustedClientIpHeader?.()?.trim().toLowerCase();
        if (!headerName)
            return undefined;
        const candidate = request.headers.get(headerName)?.split(',')[0].trim();
        return candidate && isIP(candidate) ? candidate : undefined;
    }
    function buildUpstreamHeaders(request, accessToken) {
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
    async function fetchBackend(path, search, options) {
        const urls = config.getBackendUrls();
        let lastError;
        for (const base of urls) {
            try {
                return await fetchFn(`${base}${path}${search}`, options);
            }
            catch (err) {
                lastError = err;
            }
        }
        throw lastError ?? new Error('No backend URL configured');
    }
    function authCookieOptions(expiresAt) {
        return {
            httpOnly: true,
            maxAge: maxAgeFromExpiresAt(expiresAt),
            path: '/',
            sameSite: 'lax',
            secure: config.isProduction(),
        };
    }
    function setCsrfCookie(cookies, refreshToken) {
        try {
            cookies.set(config.cookies.csrfToken, createCsrfToken(config.getSecret(), sessionBinding(refreshToken)), {
                httpOnly: false,
                path: '/',
                sameSite: 'lax',
                secure: config.isProduction(),
            });
        }
        catch (err) {
            console.error('Failed to set CSRF cookie:', err);
        }
    }
    function setAuthCookies(cookies, pair) {
        cookies.set(config.cookies.accessToken, pair.access, authCookieOptions(pair.access_expires));
        cookies.set(config.cookies.refreshToken, pair.refresh, authCookieOptions(pair.refresh_expires));
        setCsrfCookie(cookies, pair.refresh);
    }
    function clearAuthCookies(cookies) {
        for (const name of [config.cookies.accessToken, config.cookies.refreshToken, config.cookies.userInfo]) {
            cookies.set(name, '', {
                expires: new Date(0),
                httpOnly: name !== config.cookies.userInfo,
                path: '/',
                sameSite: 'lax',
                secure: config.isProduction(),
            });
        }
    }
    function validateCsrf(request, cookies, refreshToken) {
        const forwardedHost = request.headers.get('x-forwarded-host') || request.headers.get('host');
        const forwardedProto = request.headers.get('x-forwarded-proto');
        if (!isSameOriginRequest(request.url, request.headers.get('origin'), forwardedHost, forwardedProto))
            return false;
        const cookieToken = cookies.get(config.cookies.csrfToken) ?? '';
        const headerToken = request.headers.get(CSRF_HEADER) ?? '';
        const cookieBytes = Buffer.from(cookieToken);
        const headerBytes = Buffer.from(headerToken);
        if (cookieBytes.length === 0 || cookieBytes.length !== headerBytes.length)
            return false;
        if (!timingSafeEqual(cookieBytes, headerBytes))
            return false;
        return verifyCsrfToken(config.getSecret(), cookieToken, sessionBinding(refreshToken));
    }
    async function requestToken(path, body, accessToken, clientIP) {
        const headers = new Headers({ 'Content-Type': 'application/json' });
        if (accessToken)
            headers.set('Authorization', `Bearer ${accessToken}`);
        if (clientIP)
            headers.set('X-Forwarded-For', clientIP);
        return fetchBackend(path, '', {
            body: JSON.stringify(body),
            headers,
            method: 'POST',
            redirect: 'manual',
        });
    }
    async function requestRotation(refreshToken) {
        try {
            const response = await requestToken('/api/auth/tokens/refresh', { refresh: refreshToken });
            if (response.status === 409) {
                await new Promise((r) => setTimeout(r, 150));
                const cached = recentRotations.get(sessionBinding(refreshToken));
                if (cached && cached.result.pair) {
                    return cached.result;
                }
            }
            if (!response.ok) {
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
        catch {
            return { pair: null, isExplicitUnauthorized: false, isTransientFailure: true };
        }
    }
    async function rotate(refreshToken) {
        const key = sessionBinding(refreshToken);
        const cached = recentRotations.get(key);
        if (cached && Date.now() < cached.expiresAt && cached.result.pair) {
            return cached.result;
        }
        const pending = refreshRequests.get(key);
        if (pending)
            return pending;
        const rotation = (async () => {
            const res = await requestRotation(refreshToken);
            if (res.pair) {
                recentRotations.set(key, {
                    result: res,
                    expiresAt: Date.now() + ROTATION_CACHE_TTL_MS,
                });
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
    async function login(request, cookies, pathname = '/api/session') {
        if (!validateCsrf(request, cookies)) {
            return problemResponse({
                code: 'auth.csrf_failed',
                detail: 'CSRF validation failed.',
                instance: pathname,
                status: 403,
                title: 'Access Denied',
                type: 'csrf-validation-failed',
            });
        }
        const credentials = await request.json();
        const upstream = await requestToken('/api/auth/tokens', credentials, undefined, trustedClientIP(request));
        if (!upstream.ok) {
            return new Response(upstream.body, {
                headers: buildResponseHeaders(upstream),
                status: upstream.status,
            });
        }
        const pair = await upstream.json();
        if (!isTokenPair(pair)) {
            return problemResponse({
                code: 'bff.invalid_auth_response',
                detail: 'Authentication service returned invalid data.',
                instance: pathname,
                status: 502,
                title: 'Bad Gateway',
                type: 'invalid-auth-response',
            });
        }
        setAuthCookies(cookies, pair);
        return new Response(null, { status: 204, headers: { 'Cache-Control': 'private, no-store' } });
    }
    async function logout(request, cookies, pathname = '/api/session') {
        let accessToken = cookies.get(config.cookies.accessToken);
        const refreshToken = cookies.get(config.cookies.refreshToken);
        if (!validateCsrf(request, cookies, refreshToken)) {
            return problemResponse({
                code: 'auth.csrf_failed',
                detail: 'CSRF validation failed.',
                instance: pathname,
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
        clearAuthCookies(cookies);
        setCsrfCookie(cookies);
        if (revocationFailed) {
            return problemResponse({
                code: 'bff.session_revocation_failed',
                detail: 'Session revocation failed.',
                instance: pathname,
                status: 502,
                title: 'Bad Gateway',
                type: 'session-revocation-failed',
            });
        }
        return new Response(null, { status: 204, headers: { 'Cache-Control': 'private, no-store' } });
    }
    async function ensureAccessToken(cookies) {
        const accessToken = cookies.get(config.cookies.accessToken);
        const refreshToken = cookies.get(config.cookies.refreshToken);
        if (accessToken) {
            return { accessToken, refreshToken, isUnauthorized: false };
        }
        if (!refreshToken) {
            return { isUnauthorized: true };
        }
        const rotated = await rotate(refreshToken);
        if (rotated.pair) {
            setAuthCookies(cookies, rotated.pair);
            return { accessToken: rotated.pair.access, refreshToken: rotated.pair.refresh, isUnauthorized: false };
        }
        if (rotated.isExplicitUnauthorized) {
            clearAuthCookies(cookies);
            setCsrfCookie(cookies);
            return { isUnauthorized: true };
        }
        return { refreshToken, isUnauthorized: false };
    }
    async function proxyAuthenticatedRequest(request, cookies, targetPath, search = '', pathname = targetPath) {
        const body = ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer();
        let accessToken = cookies.get(config.cookies.accessToken);
        let refreshToken = cookies.get(config.cookies.refreshToken);
        const send = (token) => fetchBackend(targetPath, search, {
            body,
            headers: buildUpstreamHeaders(request, token),
            method: request.method,
            redirect: 'manual',
        });
        let upstream;
        try {
            upstream = await send(accessToken);
        }
        catch {
            return problemResponse({
                code: 'bff.backend_unavailable',
                detail: 'Backend service is temporarily unavailable.',
                instance: pathname,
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
                catch {
                    // keep upstream
                }
            }
        }
        if (rotationResult?.isTransientFailure) {
            return problemResponse({
                code: 'bff.session_refresh_unavailable',
                detail: 'Session refresh is temporarily unavailable.',
                instance: pathname,
                status: 503,
                title: 'Service Unavailable',
                type: 'session-refresh-unavailable',
            });
        }
        if (rotationResult?.pair) {
            setAuthCookies(cookies, rotationResult.pair);
        }
        else if (upstream.status === 401 && (!refreshToken || rotationResult?.isExplicitUnauthorized)) {
            clearAuthCookies(cookies);
            setCsrfCookie(cookies);
        }
        return new Response(upstream.status === 204 ? null : upstream.body, {
            headers: buildResponseHeaders(upstream),
            status: upstream.status,
        });
    }
    return {
        clearAuthCookies,
        ensureAccessToken,
        login,
        logout,
        proxyAuthenticatedRequest,
        rotate,
        sessionBinding,
        setAuthCookies,
        setCsrfCookie,
        validateCsrf,
    };
}
