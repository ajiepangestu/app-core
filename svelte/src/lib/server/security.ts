import type { Handle } from '@sveltejs/kit/hooks'

export interface SecurityHeaderOptions {
  isDevelopment: boolean
}

export interface SecurityHeaderEntry {
  key: string
  value: string
}

export function createSecurityHeaders({ isDevelopment }: SecurityHeaderOptions): SecurityHeaderEntry[] {
  return [
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
    { key: 'Permissions-Policy', value: 'camera=(self), geolocation=(self), microphone=()' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    ...(isDevelopment ? [] : [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }]),
  ]
}

export function createSecurityHandle(options: SecurityHeaderOptions): Handle {
  const headers = createSecurityHeaders(options)
  return async ({ event, resolve }) => {
    const response = await resolve(event)
    for (const { key, value } of headers) {
      if (!response.headers.has(key)) {
        response.headers.set(key, value)
      }
    }
    return response
  }
}

export function createMethodGuardHandle(options?: { allowApiPrefix?: string }): Handle {
  const apiPrefix = options?.allowApiPrefix ?? '/api/'
  return async ({ event, resolve }) => {
    const pathname = event.url.pathname
    if (
      !pathname.startsWith(apiPrefix) &&
      !pathname.startsWith('/_lookup/') &&
      !pathname.startsWith('/downloads/') &&
      !pathname.startsWith('/media/') &&
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(event.request.method)
    ) {
      // SvelteKit form actions use POST with ?/actionName or x-sveltekit-action
      const isFormAction =
        event.request.method === 'POST' &&
        (event.url.search.includes('?/') ||
          Array.from(event.url.searchParams.keys()).some((k) => k.startsWith('/')) ||
          event.request.headers.get('x-sveltekit-action') === 'true')
      if (!isFormAction) {
        return new Response('Method Not Allowed', { status: 405 })
      }
    }
    return resolve(event)
  }
}
