import {
  extractProblemViolations,
  type ProblemDetailsShape,
  type ProblemFieldViolation,
} from './problemDetails.js'

export interface ProblemTranslatorConfig {
  /** Message catalog keyed by Problem Details `code`. */
  messages: Record<string, string>
  /** Optional message catalog keyed by `${problem.code}.${violation.field}` or `${problem.code}.${violation.code}`. */
  violationMessages?: Record<string, string>
}

export interface ProblemTranslator {
  /** Returns the localized detail for a Problem Details payload. */
  translateDetail(problem: ProblemDetailsShape): string
  /** Returns the localized message for a single RFC 9457 field violation. */
  translateViolation(problem: ProblemDetailsShape, violation: ProblemFieldViolation): string
  /** Maps RFC 9457 invalid_params into field -> localized message. */
  fieldErrors(problem: ProblemDetailsShape): Record<string, string>
}

/**
 * Creates a domain-neutral Problem Details translator. Applications supply their
 * own message catalogs while the lookup precedence stays consistent.
 */
export function createProblemTranslator({
  messages,
  violationMessages = {},
}: ProblemTranslatorConfig): ProblemTranslator {
  const translateDetail = (problem: ProblemDetailsShape): string => {
    const code = typeof problem?.code === 'string' ? problem.code : undefined
    const translated = code ? messages[code] : undefined
    if (translated) return translated
    if (typeof problem?.detail === 'string' && problem.detail) return problem.detail
    if (typeof problem?.title === 'string' && problem.title) return problem.title
    return ''
  }

  const translateViolation = (
    problem: ProblemDetailsShape,
    violation: ProblemFieldViolation,
  ): string => {
    const code = typeof problem?.code === 'string' ? problem.code : undefined
    const byField = code ? violationMessages[`${code}.${violation.field}`] : undefined
    if (byField) return byField
    const byViolation = code && violation.code ? violationMessages[`${code}.${violation.code}`] : undefined
    if (byViolation) return byViolation
    return translateDetail(problem)
  }

  const fieldErrors = (problem: ProblemDetailsShape): Record<string, string> => {
    return Object.fromEntries(
      extractProblemViolations(problem).map((violation) => [
        violation.field,
        translateViolation(problem, violation),
      ]),
    )
  }

  return { translateDetail, translateViolation, fieldErrors }
}
