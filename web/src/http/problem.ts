import { NextResponse } from 'next/server.js'

export {
  extractProblemFieldErrors,
  extractProblemMessage,
  extractProblemViolations,
  type ProblemDetailsShape,
  type ProblemFieldViolation,
} from './problemDetails.js'

export interface ProblemResponseOptions {
  code: string
  detail: string
  instance?: string
  status: number
  title: string
  type: string
}

export function createProblemPayload(problemBaseUrl: string, options: ProblemResponseOptions) {
  const base = problemBaseUrl.replace(/\/+$/, '')
  return {
    type: `${base}/${options.type}`,
    title: options.title,
    status: options.status,
    detail: options.detail,
    ...(options.instance ? { instance: options.instance } : {}),
    code: options.code,
  }
}

export const PROBLEM_HEADERS = {
  'Cache-Control': 'private, no-store',
  'Content-Type': 'application/problem+json',
} as const

export function createProblemResponse(problemBaseUrl: string) {
  return function problemResponse(options: ProblemResponseOptions) {
    return NextResponse.json(createProblemPayload(problemBaseUrl, options), {
      headers: PROBLEM_HEADERS,
      status: options.status,
    })
  }
}
