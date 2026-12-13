/**
 * RFC 9457 Problem Details helpers that are safe to use on both the client
 * and the server. This module intentionally has no Next.js or Node.js imports.
 */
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
