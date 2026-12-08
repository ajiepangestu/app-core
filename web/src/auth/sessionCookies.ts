export const CSRF_HEADER = 'X-CSRF-Token'

export const isSafeMethod = (method: string) => ['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase())

export function readCookie(name: string, cookieHeader?: string) {
  const source = cookieHeader ?? (typeof document === 'undefined' ? '' : document.cookie)
  const prefix = `${name}=`
  const item = source
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix))
  return item ? decodeURIComponent(item.slice(prefix.length)) : null
}

export interface SessionCookieNames {
  ACCESS_TOKEN_COOKIE: string
  REFRESH_TOKEN_COOKIE: string
  CSRF_TOKEN_COOKIE: string
  USER_INFO_COOKIE: string
}

export function createSessionCookieNames(prefix: string): SessionCookieNames {
  const clean = prefix.trim().replace(/_+$/, '')
  return {
    ACCESS_TOKEN_COOKIE: `${clean}_access_token`,
    REFRESH_TOKEN_COOKIE: `${clean}_refresh_token`,
    CSRF_TOKEN_COOKIE: `${clean}_csrf_token`,
    USER_INFO_COOKIE: `${clean}_user_info`,
  }
}

export function getDefaultSessionCookieNames(): SessionCookieNames {
  const slug = (process.env.NEXT_PUBLIC_APP_SLUG || 'app').trim() || 'app'
  return createSessionCookieNames(slug)
}
