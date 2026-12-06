import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{43}$/

const signature = (secret: string, nonce: string, sessionBinding: string) =>
  createHmac('sha256', secret).update(`${nonce}.${sessionBinding}`).digest('base64url')

export function createCsrfToken(secret: string, sessionBinding: string) {
  const nonce = randomBytes(32).toString('base64url')
  return `${nonce}.${signature(secret, nonce, sessionBinding)}`
}

export function verifyCsrfToken(secret: string, token: string, sessionBinding: string) {
  if (!TOKEN_PATTERN.test(token)) return false
  const [nonce, providedSignature] = token.split('.')
  const expectedSignature = signature(secret, nonce, sessionBinding)
  const provided = Buffer.from(providedSignature)
  const expected = Buffer.from(expectedSignature)
  return provided.length === expected.length && timingSafeEqual(provided, expected)
}

export function isSameOriginRequest(
  requestUrl: string,
  origin: string | null,
  forwardedHost?: string | null,
  forwardedProto?: string | null,
) {
  if (!origin) return false
  try {
    const originUrl = new URL(origin)
    const reqUrl = new URL(requestUrl)

    if (originUrl.origin === reqUrl.origin) return true

    const proto = forwardedProto?.split(',')[0].trim() || reqUrl.protocol.replace(':', '')
    const host = forwardedHost?.split(',')[0].trim()
    if (host) {
      const forwardedOrigin = `${proto}://${host}`
      if (originUrl.origin === new URL(forwardedOrigin).origin) {
        return true
      }
    }

    return false
  } catch {
    return false
  }
}
