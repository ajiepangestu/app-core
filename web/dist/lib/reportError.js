export function isExpectedClientProblem(error) {
    if (!error || typeof error !== 'object')
        return false;
    const status = error.status;
    return typeof status === 'number' && status >= 400 && status < 500;
}
function defaultExtractMessage(error) {
    if (error instanceof Error)
        return error.message;
    if (error && typeof error === 'object') {
        const shape = error;
        if (typeof shape.detail === 'string' && shape.detail)
            return shape.detail;
        if (typeof shape.title === 'string' && shape.title)
            return shape.title;
        if (typeof shape.message === 'string' && shape.message)
            return shape.message;
    }
    return String(error);
}
/**
 * Reports a failure through one replaceable boundary.
 * Expected 4xx RFC 9457 Problem Details responses log as warnings so Next.js
 * dev error overlays do not obscure inline validation feedback.
 */
export function reportError(context, error, extractMessage = defaultExtractMessage) {
    const message = extractMessage(error);
    if (isExpectedClientProblem(error)) {
        console.warn(`[${context}] ${message}`, error);
        return;
    }
    console.error(`[${context}] ${message}`, error);
}
