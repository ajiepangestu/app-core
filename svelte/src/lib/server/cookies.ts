export interface CookieNames {
  accessToken: string
  refreshToken: string
  csrfToken: string
  userInfo: string
}

export const CSRF_HEADER = 'X-CSRF-Token'

export function isSafeMethod(method: string): boolean {
  return ['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase())
}

export function maxAgeFromExpiresAt(expiresAt: number, nowSeconds = Math.floor(Date.now() / 1000)): number {
  return Math.max(0, expiresAt - nowSeconds)
}
