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
