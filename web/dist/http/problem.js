import { NextResponse } from 'next/server.js';
export { extractProblemFieldErrors, extractProblemMessage, extractProblemViolations, } from './problemDetails.js';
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
