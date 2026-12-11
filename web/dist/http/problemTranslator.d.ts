import { type ProblemDetailsShape, type ProblemFieldViolation } from './problemDetails.js';
export interface ProblemTranslatorConfig {
    /** Message catalog keyed by Problem Details `code`. */
    messages: Record<string, string>;
    /** Optional message catalog keyed by `${problem.code}.${violation.field}` or `${problem.code}.${violation.code}`. */
    violationMessages?: Record<string, string>;
}
export interface ProblemTranslator {
    /** Returns the localized detail for a Problem Details payload. */
    translateDetail(problem: ProblemDetailsShape): string;
    /** Returns the localized message for a single RFC 9457 field violation. */
    translateViolation(problem: ProblemDetailsShape, violation: ProblemFieldViolation): string;
    /** Maps RFC 9457 invalid_params into field -> localized message. */
    fieldErrors(problem: ProblemDetailsShape): Record<string, string>;
}
/**
 * Creates a domain-neutral Problem Details translator. Applications supply their
 * own message catalogs while the lookup precedence stays consistent.
 */
export declare function createProblemTranslator({ messages, violationMessages, }: ProblemTranslatorConfig): ProblemTranslator;
