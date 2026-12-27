export const DEFAULT_AUTHENTICATED_PATH = '/dashboard';
const INTERNAL_ORIGIN = 'https://app.internal';
export function getSafeInternalRedirect(candidate, fallback = DEFAULT_AUTHENTICATED_PATH) {
    if (!candidate?.startsWith('/') || candidate.startsWith('//') || candidate === '/')
        return fallback;
    try {
        const parsed = new URL(candidate, INTERNAL_ORIGIN);
        if (parsed.origin !== INTERNAL_ORIGIN || parsed.pathname === '/')
            return fallback;
        return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
    catch {
        return fallback;
    }
}
