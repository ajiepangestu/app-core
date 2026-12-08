export const CSRF_HEADER = 'X-CSRF-Token';
export function isSafeMethod(method) {
    return ['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase());
}
export function maxAgeFromExpiresAt(expiresAt, nowSeconds = Math.floor(Date.now() / 1000)) {
    return Math.max(0, expiresAt - nowSeconds);
}
