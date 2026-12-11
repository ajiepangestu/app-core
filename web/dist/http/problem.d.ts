import { NextResponse } from 'next/server.js';
export interface ProblemResponseOptions {
    code: string;
    detail: string;
    instance?: string;
    status: number;
    title: string;
    type: string;
}
export declare function createProblemPayload(problemBaseUrl: string, options: ProblemResponseOptions): {
    code: string;
    instance?: string | undefined;
    type: string;
    title: string;
    status: number;
    detail: string;
};
export declare const PROBLEM_HEADERS: {
    readonly 'Cache-Control': "private, no-store";
    readonly 'Content-Type': "application/problem+json";
};
export declare function createProblemResponse(problemBaseUrl: string): (options: ProblemResponseOptions) => NextResponse<{
    code: string;
    instance?: string | undefined;
    type: string;
    title: string;
    status: number;
    detail: string;
}>;
export interface ProblemFieldViolation {
    code?: string;
    detail: string;
    field: string;
    pointer: string;
}
export interface ProblemDetailsShape {
    type?: string;
    title?: string;
    status?: number;
    detail?: string;
    instance?: string;
    code?: string;
    message?: string;
    error?: string;
    errors?: Record<string, string | string[]>;
    invalid_params?: ProblemFieldViolation[];
}
/** Reads RFC 9457 invalid_params without inferring fields from messages or legacy error shapes. */
export declare function extractProblemViolations(problem: unknown): ProblemFieldViolation[];
/** Extracts the legacy errors object. RFC 9457 consumers must use extractProblemViolations instead. */
export declare function extractProblemFieldErrors(problem: unknown): Record<string, string>;
export declare function extractProblemMessage(error: unknown, fallback?: string, translator?: (problem: ProblemDetailsShape) => string | undefined): string;
