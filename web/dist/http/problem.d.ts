import { NextResponse } from 'next/server.js';
export { extractProblemFieldErrors, extractProblemMessage, extractProblemViolations, type ProblemDetailsShape, type ProblemFieldViolation, } from './problemDetails.js';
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
