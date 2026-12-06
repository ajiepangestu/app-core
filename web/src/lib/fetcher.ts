import { CSRF_HEADER, isSafeMethod, readCookie } from '../auth/sessionCookies.js'
import { notifyUnauthorized } from './contextBridge.js'

export type QueryPrimitive = string | number | boolean

export type FetchWithAuthParams = Omit<RequestInit, 'body' | 'headers' | 'method'> & {
  url: string
  method?: string
  params?: Record<string, QueryPrimitive>
  body?: BodyInit | Record<string, unknown> | null
  headers?: HeadersInit
}

export interface CreateFetchWithAuthOptions {
  csrfCookieName: string
  loginPath?: string
}

export function createFetchWithAuth({ csrfCookieName, loginPath = '/signin' }: CreateFetchWithAuthOptions) {
  const redirectToLogin = () => {
    if (typeof window !== 'undefined') {
      window.location.href = loginPath
    }
  }

  return async function fetchWithAuth({
    url,
    method = 'GET',
    params,
    body,
    headers = {},
    ...requestOptions
  }: FetchWithAuthParams): Promise<Response> {
    const requestHeaders = new Headers(headers)
    if (!isSafeMethod(method)) {
      const csrfToken = readCookie(csrfCookieName)
      if (csrfToken) requestHeaders.set(CSRF_HEADER, csrfToken)
    }

    let queryString = ''
    if (params) {
      const searchParams = new URLSearchParams()
      Object.entries(params).forEach(([key, value]) => {
        searchParams.append(key, String(value))
      })
      queryString = searchParams.toString()
    }

    const fullUrl = queryString ? `${url}?${queryString}` : url

    const requestInit: RequestInit = {
      ...requestOptions,
      method,
      headers: requestHeaders,
      credentials: 'same-origin',
    }

    if (body && method !== 'GET') {
      if (body instanceof FormData) {
        requestInit.body = body
        requestHeaders.delete('Content-Type')
      } else if (typeof body === 'string') {
        if (!requestHeaders.has('Content-Type')) {
          requestHeaders.set('Content-Type', 'application/json')
        }
        requestInit.body = body
      } else if (body instanceof Blob || body instanceof ArrayBuffer || ArrayBuffer.isView(body)) {
        requestInit.body = body
      } else if (body instanceof URLSearchParams || body instanceof ReadableStream) {
        requestInit.body = body
      } else {
        if (!requestHeaders.has('Content-Type')) {
          requestHeaders.set('Content-Type', 'application/json')
        }
        requestInit.body = JSON.stringify(body)
      }
    }

    try {
      const response = await fetch(fullUrl, requestInit)

      if (response.status === 401) {
        notifyUnauthorized()
        setTimeout(() => redirectToLogin(), 100)
      }

      return response
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      console.error(error)
      throw error
    }
  }
}
