import { NextResponse } from 'next/server.js';
export function createProblemPayload(problemBaseUrl, options) {
    const base = problemBaseUrl.replace(/\/+$/, '');
    return {
        type: `${base}/${options.type}`,
        title: options.title,
        status: options.status,
        detail: options.detail,
        ...(options.instance ? { instance: options.instance } : {}),
        code: options.code,
    };
}
export const PROBLEM_HEADERS = {
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/problem+json',
};
export function createProblemResponse(problemBaseUrl) {
    return function problemResponse(options) {
        return NextResponse.json(createProblemPayload(problemBaseUrl, options), {
            headers: PROBLEM_HEADERS,
            status: options.status,
        });
    };
}
/** Accepts only entries that satisfy the API contract: field, detail, and pointer must be strings; code is optional. */
function isProblemFieldViolation(value) {
    if (!value || typeof value !== 'object')
        return false;
    const violation = value;
    return (typeof violation.field === 'string' &&
        typeof violation.detail === 'string' &&
        typeof violation.pointer === 'string');
}
/** Reads RFC 9457 invalid_params without inferring fields from messages or legacy error shapes. */
export function extractProblemViolations(problem) {
    if (!problem || typeof problem !== 'object')
        return [];
    const violations = problem.invalid_params;
    if (!Array.isArray(violations))
        return [];
    return violations.filter(isProblemFieldViolation);
}
/** Extracts the legacy errors object. RFC 9457 consumers must use extractProblemViolations instead. */
export function extractProblemFieldErrors(problem) {
    if (!problem || typeof problem !== 'object')
        return {};
    const errors = problem.errors;
    if (!errors || typeof errors !== 'object')
        return {};
    const out = {};
    for (const [field, value] of Object.entries(errors)) {
        if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'string') {
            out[field] = value[0];
        }
        else if (typeof value === 'string' && value) {
            out[field] = value;
        }
    }
    return out;
}
export function extractProblemMessage(error, fallback = 'An unexpected error occurred', translator) {
    if (error instanceof Error)
        return error.message;
    if (!error || typeof error !== 'object') {
        return typeof error === 'string' && error ? error : fallback;
    }
    const shape = error;
    if (translator) {
        const translated = translator(shape);
        if (translated)
            return translated;
    }
    if (typeof shape.detail === 'string' && shape.detail)
        return shape.detail;
    if (typeof shape.title === 'string' && shape.title)
        return shape.title;
    if (typeof shape.message === 'string' && shape.message)
        return shape.message;
    if (typeof shape.error === 'string' && shape.error)
        return shape.error;
    const fieldErrors = extractProblemFieldErrors(shape);
    const firstFieldError = Object.values(fieldErrors)[0];
    return firstFieldError || fallback;
}
