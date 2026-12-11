import { extractProblemViolations, } from './problemDetails.js';
/**
 * Creates a domain-neutral Problem Details translator. Applications supply their
 * own message catalogs while the lookup precedence stays consistent.
 */
export function createProblemTranslator({ messages, violationMessages = {}, }) {
    const translateDetail = (problem) => {
        const code = typeof problem?.code === 'string' ? problem.code : undefined;
        const translated = code ? messages[code] : undefined;
        if (translated)
            return translated;
        if (typeof problem?.detail === 'string' && problem.detail)
            return problem.detail;
        if (typeof problem?.title === 'string' && problem.title)
            return problem.title;
        return '';
    };
    const translateViolation = (problem, violation) => {
        const code = typeof problem?.code === 'string' ? problem.code : undefined;
        const byField = code ? violationMessages[`${code}.${violation.field}`] : undefined;
        if (byField)
            return byField;
        const byViolation = code && violation.code ? violationMessages[`${code}.${violation.code}`] : undefined;
        if (byViolation)
            return byViolation;
        return translateDetail(problem);
    };
    const fieldErrors = (problem) => {
        return Object.fromEntries(extractProblemViolations(problem).map((violation) => [
            violation.field,
            translateViolation(problem, violation),
        ]));
    };
    return { translateDetail, translateViolation, fieldErrors };
}
