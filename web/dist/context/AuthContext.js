'use client';
import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { readCookie } from '../auth/sessionCookies.js';
const RETRY_DELAYS_MS = [2000, 4000, 8000];
const DEFAULT_SESSION_PROBE_INTERVAL_MS = 4 * 60 * 1000;
async function probeSession(endpoint) {
    try {
        const response = await fetch(endpoint, {
            cache: 'no-store',
            credentials: 'same-origin',
        });
        if (response.status === 401 || response.status === 403) {
            return { ok: false, transient: false };
        }
        if (!response.ok) {
            return { ok: false, transient: true };
        }
        const user = (await response.json());
        return { ok: true, transient: false, user };
    }
    catch {
        return { ok: false, transient: true };
    }
}
function defaultIsValidUser(user) {
    return Boolean(user && typeof user === 'object' && 'role' in user && user.role);
}
const AuthContext = createContext(undefined);
export function AuthProvider({ children, initialUser = null, userInfoCookieName, storageKey = `${(process.env.NEXT_PUBLIC_APP_SLUG || 'app').trim() || 'app'}_auth_user`, sessionEndpoint = '/api/session', sessionRequest, probeIntervalMs = DEFAULT_SESSION_PROBE_INTERVAL_MS, isValidUser = (defaultIsValidUser), }) {
    const getInitialAuthState = () => {
        if (initialUser && isValidUser(initialUser)) {
            return {
                isAuthenticated: true,
                isLoading: false,
                currentUser: initialUser,
            };
        }
        return {
            isAuthenticated: false,
            isLoading: true,
            currentUser: null,
        };
    };
    const [authState, setAuthState] = useState(getInitialAuthState);
    const retryCount = useRef(0);
    const probeTimer = useRef(null);
    const clearSession = useCallback(() => {
        if (typeof window !== 'undefined') {
            try {
                sessionStorage.removeItem(storageKey);
                document.cookie = `${userInfoCookieName}=; path=/; max-age=0`;
            }
            catch {
                // ignore
            }
        }
        setAuthState({ currentUser: null, isAuthenticated: false, isLoading: false });
    }, [storageKey, userInfoCookieName]);
    const refreshSession = useCallback(async (retries = RETRY_DELAYS_MS.length) => {
        const result = await probeSession(sessionEndpoint);
        if (result.ok && result.user) {
            retryCount.current = 0;
            if (typeof window !== 'undefined') {
                try {
                    sessionStorage.setItem(storageKey, JSON.stringify(result.user));
                    document.cookie = `${userInfoCookieName}=${encodeURIComponent(JSON.stringify(result.user))}; path=/; max-age=2592000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
                }
                catch {
                    // ignore
                }
            }
            setAuthState({ currentUser: result.user, isAuthenticated: true, isLoading: false });
            return true;
        }
        if (result.transient && retries > 0) {
            const attempt = RETRY_DELAYS_MS.length - retries;
            const delay = RETRY_DELAYS_MS[attempt] ?? RETRY_DELAYS_MS[RETRY_DELAYS_MS.length - 1];
            await new Promise((resolve) => setTimeout(resolve, delay));
            return refreshSession(retries - 1);
        }
        if (result.transient) {
            setAuthState((prev) => ({ ...prev, isLoading: false }));
            return false;
        }
        clearSession();
        return false;
    }, [clearSession, sessionEndpoint, storageKey, userInfoCookieName]);
    const pendingLoginRef = useRef(null);
    const login = useCallback(async (credentials) => {
        if (pendingLoginRef.current) {
            return pendingLoginRef.current;
        }
        const task = (async () => {
            const response = await sessionRequest('POST', credentials);
            if (!response.ok)
                throw new Error('Authentication failed');
            if (!(await refreshSession()))
                throw new Error('Unable to load authenticated session');
        })();
        pendingLoginRef.current = task;
        try {
            await task;
        }
        finally {
            pendingLoginRef.current = null;
        }
    }, [refreshSession, sessionRequest]);
    const logout = useCallback(async () => {
        try {
            await sessionRequest('DELETE');
        }
        finally {
            clearSession();
        }
    }, [clearSession, sessionRequest]);
    useEffect(() => {
        if (!initialUser && typeof window !== 'undefined') {
            try {
                const cookieVal = readCookie(userInfoCookieName);
                if (cookieVal) {
                    const user = JSON.parse(cookieVal);
                    if (isValidUser(user)) {
                        setAuthState({ isAuthenticated: true, isLoading: false, currentUser: user });
                    }
                }
                else {
                    const cached = sessionStorage.getItem(storageKey);
                    if (cached) {
                        const user = JSON.parse(cached);
                        if (isValidUser(user)) {
                            setAuthState({ isAuthenticated: true, isLoading: false, currentUser: user });
                        }
                    }
                }
            }
            catch {
                // ignore storage errors
            }
        }
        void refreshSession();
    }, [initialUser, isValidUser, refreshSession, storageKey, userInfoCookieName]);
    useEffect(() => {
        const onVisibility = () => {
            if (document.visibilityState === 'visible') {
                void refreshSession();
            }
        };
        document.addEventListener('visibilitychange', onVisibility);
        return () => document.removeEventListener('visibilitychange', onVisibility);
    }, [refreshSession]);
    useEffect(() => {
        const schedule = () => {
            probeTimer.current = setTimeout(async () => {
                if (document.visibilityState === 'visible') {
                    await refreshSession();
                }
                schedule();
            }, probeIntervalMs);
        };
        schedule();
        return () => {
            if (probeTimer.current)
                clearTimeout(probeTimer.current);
        };
    }, [probeIntervalMs, refreshSession]);
    return (_jsx(AuthContext.Provider, { value: {
            ...authState,
            clearSession,
            login,
            logout,
            refreshSession,
        }, children: children }));
}
export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return context;
}
