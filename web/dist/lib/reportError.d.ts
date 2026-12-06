export interface ClientProblemShape {
    status?: number;
    detail?: string;
    title?: string;
    message?: string;
}
export declare function isExpectedClientProblem(error: unknown): error is ClientProblemShape;
/**
 * Reports a failure through one replaceable boundary.
 * Expected 4xx RFC 9457 Problem Details responses log as warnings so Next.js
 * dev error overlays do not obscure inline validation feedback.
 */
export declare function reportError(context: string, error: unknown, extractMessage?: (err: unknown) => string): void;
