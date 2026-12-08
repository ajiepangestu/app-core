import type { Cookies } from '@sveltejs/kit'
import { isIP } from 'node:net'

export class ProblemError extends Error {
  status: number
  problem: Record<string, unknown>

  constructor(status: number, problem: Record<string, unknown>) {
    super(String(problem.detail || problem.title || `HTTP ${status}`))
    this.name = 'ProblemError'
    this.status = status
    this.problem = problem
  }
}

export interface RequestEventLike {
  request: Request
  cookies: Cookies
  locals: {
    accessToken?: string
    refreshToken?: string
  }
}

export interface CreateServerFetcherOptions {
  getBaseUrls: () => string[]
  getRequestEvent: () => RequestEventLike
  trustedIpHeader?: () => string | undefined
  onRefresh?: (cookies: Cookies) => Promise<string | undefined>
  fetchImpl?: typeof fetch
}

export function createServerFetcher(options: CreateServerFetcherOptions) {
  const fetchFn = options.fetchImpl ?? fetch

  return async function serverFetcher<T>(url: string, init?: RequestInit): Promise<T> {
    const event = options.getRequestEvent()
    const baseUrls = options.getBaseUrls()
    const headers = new Headers(init?.headers)

    if (event.locals.accessToken) {
      headers.set('Authorization', `Bearer ${event.locals.accessToken}`)
    }

    const ipHeader = options.trustedIpHeader?.()?.trim().toLowerCase()
    if (ipHeader) {
      const candidate = event.request.headers.get(ipHeader)?.split(',')[0].trim()
      if (candidate && isIP(candidate)) {
        headers.set('X-Forwarded-For', candidate)
      }
    }

    const send = async (token?: string) => {
      if (token) headers.set('Authorization', `Bearer ${token}`)
      let lastErr: unknown
      for (const base of baseUrls) {
        try {
          return await fetchFn(`${base}${url}`, {
            ...init,
            headers,
            redirect: 'manual',
          })
        } catch (err) {
          lastErr = err
        }
      }
      throw lastErr ?? new Error('No backend URL configured')
    }

    let response = await send(event.locals.accessToken)

    if (response.status === 401 && options.onRefresh) {
      const newToken = await options.onRefresh(event.cookies)
      if (newToken) {
        event.locals.accessToken = newToken
        response = await send(newToken)
      }
    }

    if (!response.ok) {
      let problem: Record<string, unknown> = {
        status: response.status,
        title: response.statusText || 'Request Failed',
      }
      try {
        problem = (await response.json()) as Record<string, unknown>
      } catch {
        // non-JSON error
      }
      throw new ProblemError(response.status, problem)
    }

    let data: unknown = undefined
    if (response.status !== 204) {
      const contentType = response.headers.get('Content-Type') || ''
      if (contentType.includes('application/json')) {
        data = await response.json()
      } else {
        data = await response.text()
      }
    }

    return {
      data,
      status: response.status,
      headers: response.headers,
    } as T
  }
}
