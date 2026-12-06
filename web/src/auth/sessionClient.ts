import { CSRF_HEADER, readCookie } from './sessionCookies.js'

export function createSessionRequest(csrfCookieName: string, endpoint = '/api/session') {
  return async function sessionRequest(method: 'POST' | 'DELETE', body?: unknown) {
    const csrfToken = readCookie(csrfCookieName)
    if (!csrfToken) throw new Error('CSRF token is unavailable')
    return fetch(endpoint, {
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'same-origin',
      headers: {
        [CSRF_HEADER]: csrfToken,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      method,
    })
  }
}
