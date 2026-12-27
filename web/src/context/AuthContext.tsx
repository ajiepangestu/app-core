'use client'

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { readCookie } from '../auth/sessionCookies.js'

const RETRY_DELAYS_MS = [2000, 4000, 8000]
const DEFAULT_SESSION_PROBE_INTERVAL_MS = 4 * 60 * 1000

export interface AuthUserShape {
  role?: string
}

export interface AuthState<TUser extends AuthUserShape = AuthUserShape> {
  isAuthenticated: boolean
  isLoading: boolean
  currentUser: TUser | null
}

export interface AuthContextType<TUser extends AuthUserShape = AuthUserShape> extends AuthState<TUser> {
  clearSession: () => void
  login: (credentials: { username: string; password: string }) => Promise<void>
  logout: () => Promise<void>
  refreshSession: () => Promise<boolean>
}

export interface AuthProviderProps<TUser extends AuthUserShape = AuthUserShape> {
  children: React.ReactNode
  initialUser?: TUser | null
  userInfoCookieName: string
  storageKey?: string
  sessionEndpoint?: string
  sessionRequest: (method: 'POST' | 'DELETE', body?: unknown) => Promise<Response>
  probeIntervalMs?: number
  isValidUser?: (user: unknown) => user is TUser
}

async function probeSession<TUser>(endpoint: string): Promise<{
  ok: boolean
  transient: boolean
  user?: TUser
}> {
  try {
    const response = await fetch(endpoint, {
      cache: 'no-store',
      credentials: 'same-origin',
    })
    if (response.status === 401 || response.status === 403) {
      return { ok: false, transient: false }
    }
    if (!response.ok) {
      return { ok: false, transient: true }
    }
    const user = (await response.json()) as TUser
    return { ok: true, transient: false, user }
  } catch {
    return { ok: false, transient: true }
  }
}

function defaultIsValidUser<TUser extends AuthUserShape>(user: unknown): user is TUser {
  return Boolean(user && typeof user === 'object' && 'role' in user && (user as AuthUserShape).role)
}

const AuthContext = createContext<AuthContextType<AuthUserShape> | undefined>(undefined)

export function AuthProvider<TUser extends AuthUserShape = AuthUserShape>({
  children,
  initialUser = null,
  userInfoCookieName,
  storageKey = `${(process.env.NEXT_PUBLIC_APP_SLUG || 'app').trim() || 'app'}_auth_user`,
  sessionEndpoint = '/api/session',
  sessionRequest,
  probeIntervalMs = DEFAULT_SESSION_PROBE_INTERVAL_MS,
  isValidUser = defaultIsValidUser<TUser>,
}: AuthProviderProps<TUser>) {
  const getInitialAuthState = (): AuthState<TUser> => {
    if (initialUser && isValidUser(initialUser)) {
      return {
        isAuthenticated: true,
        isLoading: false,
        currentUser: initialUser,
      }
    }
    return {
      isAuthenticated: false,
      isLoading: true,
      currentUser: null,
    }
  }

  const [authState, setAuthState] = useState<AuthState<TUser>>(getInitialAuthState)
  const retryCount = useRef(0)
  const probeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearSession = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.removeItem(storageKey)
        document.cookie = `${userInfoCookieName}=; path=/; max-age=0`
      } catch {
        // ignore
      }
    }
    setAuthState({ currentUser: null, isAuthenticated: false, isLoading: false })
  }, [storageKey, userInfoCookieName])

  const refreshSession = useCallback(
    async (retries = RETRY_DELAYS_MS.length): Promise<boolean> => {
      const result = await probeSession<TUser>(sessionEndpoint)
      if (result.ok && result.user) {
        retryCount.current = 0
        if (typeof window !== 'undefined') {
          try {
            sessionStorage.setItem(storageKey, JSON.stringify(result.user))
            document.cookie = `${userInfoCookieName}=${encodeURIComponent(JSON.stringify(result.user))}; path=/; max-age=2592000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`
          } catch {
            // ignore
          }
        }
        setAuthState({ currentUser: result.user, isAuthenticated: true, isLoading: false })
        return true
      }
      if (result.transient && retries > 0) {
        const attempt = RETRY_DELAYS_MS.length - retries
        const delay = RETRY_DELAYS_MS[attempt] ?? RETRY_DELAYS_MS[RETRY_DELAYS_MS.length - 1]
        await new Promise((resolve) => setTimeout(resolve, delay))
        return refreshSession(retries - 1)
      }
      if (result.transient) {
        setAuthState((prev) => ({ ...prev, isLoading: false }))
        return false
      }
      clearSession()
      return false
    },
    [clearSession, sessionEndpoint, storageKey, userInfoCookieName],
  )

  const pendingLoginRef = useRef<Promise<void> | null>(null)

  const login = useCallback(
    async (credentials: { username: string; password: string }) => {
      if (pendingLoginRef.current) {
        return pendingLoginRef.current
      }
      const task = (async () => {
        const response = await sessionRequest('POST', credentials)
        if (!response.ok) throw new Error('Authentication failed')
        if (!(await refreshSession())) throw new Error('Unable to load authenticated session')
      })()
      pendingLoginRef.current = task
      try {
        await task
      } finally {
        pendingLoginRef.current = null
      }
    },
    [refreshSession, sessionRequest],
  )

  const logout = useCallback(async () => {
    try {
      await sessionRequest('DELETE')
    } finally {
      clearSession()
    }
  }, [clearSession, sessionRequest])

  useEffect(() => {
    if (!initialUser && typeof window !== 'undefined') {
      try {
        const cookieVal = readCookie(userInfoCookieName)
        if (cookieVal) {
          const user = JSON.parse(cookieVal)
          if (isValidUser(user)) {
            setAuthState({ isAuthenticated: true, isLoading: false, currentUser: user })
          }
        } else {
          const cached = sessionStorage.getItem(storageKey)
          if (cached) {
            const user = JSON.parse(cached)
            if (isValidUser(user)) {
              setAuthState({ isAuthenticated: true, isLoading: false, currentUser: user })
            }
          }
        }
      } catch {
        // ignore storage errors
      }
    }
    void refreshSession()
  }, [initialUser, isValidUser, refreshSession, storageKey, userInfoCookieName])

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void refreshSession()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [refreshSession])

  useEffect(() => {
    const schedule = () => {
      probeTimer.current = setTimeout(async () => {
        if (document.visibilityState === 'visible') {
          await refreshSession()
        }
        schedule()
      }, probeIntervalMs)
    }
    schedule()
    return () => {
      if (probeTimer.current) clearTimeout(probeTimer.current)
    }
  }, [probeIntervalMs, refreshSession])

  return (
    <AuthContext.Provider
      value={{
        ...(authState as AuthState<AuthUserShape>),
        clearSession,
        login,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth<TUser extends AuthUserShape = AuthUserShape>(): AuthContextType<TUser> {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context as unknown as AuthContextType<TUser>
}
