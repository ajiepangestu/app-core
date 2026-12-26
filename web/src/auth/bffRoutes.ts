import type { NextRequest } from 'next/server.js'
import type { NextResponse } from 'next/server.js'

import type { ProblemResponseOptions } from '../http/problem.js'
import { isSafeMethod } from './sessionCookies.js'

export interface BffRouteDependencies {
  bff: {
    clearAuthCookies: (response: NextResponse) => void
    login: (request: NextRequest) => Promise<NextResponse>
    logout: (request: NextRequest) => Promise<NextResponse>
    proxyAuthenticatedRequest: (request: NextRequest, targetPath: string) => Promise<NextResponse>
    setCsrfCookie: (response: NextResponse, refreshToken?: string) => void
    validateCsrf: (request: NextRequest, refreshToken?: string) => boolean
  }
  cookies: {
    REFRESH_TOKEN_COOKIE: string
    USER_INFO_COOKIE?: string
  }
  problemResponse: (options: ProblemResponseOptions) => NextResponse
}

type PathRouteContext = { params: Promise<{ path: string[] }> }

export function createApiProxyHandlers(deps: BffRouteDependencies) {
  async function handle(request: NextRequest, context: PathRouteContext) {
    const { path } = await context.params
    if (path[0] === 'token' || path[0] === 'schema') {
      return deps.problemResponse({
        code: 'http.route_not_found',
        detail: 'The requested route does not exist.',
        instance: request.nextUrl.pathname,
        status: 404,
        title: 'Route Not Found',
        type: 'route-not-found',
      })
    }
    const refreshToken = request.cookies.get(deps.cookies.REFRESH_TOKEN_COOKIE)?.value
    if (!isSafeMethod(request.method) && !deps.bff.validateCsrf(request, refreshToken)) {
      return deps.problemResponse({
        code: 'auth.csrf_failed',
        detail: 'CSRF validation failed.',
        instance: request.nextUrl.pathname,
        status: 403,
        title: 'Access Denied',
        type: 'csrf-validation-failed',
      })
    }
    try {
      return await deps.bff.proxyAuthenticatedRequest(request, `/api/${path.join('/')}`)
    } catch {
      return deps.problemResponse({
        code: 'bff.api_unavailable',
        detail: 'API service is unavailable.',
        instance: request.nextUrl.pathname,
        status: 502,
        title: 'Bad Gateway',
        type: 'api-unavailable',
      })
    }
  }

  return {
    GET: handle,
    POST: handle,
    PUT: handle,
    PATCH: handle,
    DELETE: handle,
  }
}

export function createMediaProxyHandler(deps: Pick<BffRouteDependencies, 'bff' | 'problemResponse'>) {
  return async function GET(request: NextRequest, context: PathRouteContext) {
    const { path } = await context.params
    try {
      return await deps.bff.proxyAuthenticatedRequest(request, `/media/${path.join('/')}`)
    } catch {
      return deps.problemResponse({
        code: 'bff.media_unavailable',
        detail: 'Media service is unavailable.',
        instance: request.nextUrl.pathname,
        status: 502,
        title: 'Bad Gateway',
        type: 'media-unavailable',
      })
    }
  }
}

export function createSessionRouteHandlers(deps: BffRouteDependencies) {
  async function GET(request: NextRequest) {
    try {
      const response = await deps.bff.proxyAuthenticatedRequest(request, '/api/auth/user-info')
      const rotatedRefresh = response.cookies.get(deps.cookies.REFRESH_TOKEN_COOKIE)?.value
      const currentRefresh = request.cookies.get(deps.cookies.REFRESH_TOKEN_COOKIE)?.value
      deps.bff.setCsrfCookie(
        response,
        response.status === 401 ? undefined : rotatedRefresh || currentRefresh,
      )
      if (response.status === 200 && deps.cookies.USER_INFO_COOKIE) {
        const cloned = response.clone()
        try {
          const bodyText = await cloned.text()
          if (bodyText) {
            response.cookies.set(deps.cookies.USER_INFO_COOKIE, encodeURIComponent(bodyText), {
              httpOnly: false,
              maxAge: 2592000,
              path: '/',
              priority: 'high',
              sameSite: 'lax',
              secure: process.env.NODE_ENV === 'production',
            })
          }
        } catch {}
      }
      return response
    } catch (err) {
      console.error('GET /api/session error:', err)
      return deps.problemResponse({
        code: 'bff.session_unavailable',
        detail: 'Session service is temporarily unavailable.',
        instance: request.nextUrl.pathname,
        status: 502,
        title: 'Bad Gateway',
        type: 'session-unavailable',
      })
    }
  }

  async function POST(request: NextRequest) {
    try {
      return await deps.bff.login(request)
    } catch {
      return deps.problemResponse({
        code: 'bff.authentication_unavailable',
        detail: 'Authentication service is unavailable.',
        instance: request.nextUrl.pathname,
        status: 502,
        title: 'Bad Gateway',
        type: 'authentication-unavailable',
      })
    }
  }

  async function DELETE(request: NextRequest) {
    try {
      return await deps.bff.logout(request)
    } catch {
      const response = deps.problemResponse({
        code: 'bff.session_revocation_failed',
        detail: 'Session revocation failed.',
        instance: request.nextUrl.pathname,
        status: 502,
        title: 'Bad Gateway',
        type: 'session-revocation-failed',
      })
      deps.bff.clearAuthCookies(response)
      deps.bff.setCsrfCookie(response)
      return response
    }
  }

  return { GET, POST, DELETE }
}
