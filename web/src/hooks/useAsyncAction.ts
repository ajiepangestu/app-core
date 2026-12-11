'use client'

import { useCallback, useRef, useState } from 'react'

export interface UseAsyncActionOptions {
  /** Called when the action rejects. When omitted, the error is rethrown. */
  onError?: (error: unknown) => void
  /** Force rethrowing after onError. Defaults to `true` when onError is omitted. */
  rethrow?: boolean
}

export interface UseAsyncActionResult<Args extends unknown[], Result> {
  isPending: boolean
  run: (...args: Args) => Promise<Result | undefined>
}

/**
 * Wraps an async action with a stable pending flag and prevents concurrent runs.
 * UI-specific error reporting stays in the caller through `onError`.
 */
export function useAsyncAction<Args extends unknown[], Result>(
  action: (...args: Args) => Promise<Result>,
  options: UseAsyncActionOptions = {},
): UseAsyncActionResult<Args, Result> {
  const [isPending, setIsPending] = useState(false)
  const pendingRef = useRef(false)
  const actionRef = useRef(action)
  const optionsRef = useRef(options)

  actionRef.current = action
  optionsRef.current = options

  const run = useCallback(async (...args: Args): Promise<Result | undefined> => {
    if (pendingRef.current) return undefined
    pendingRef.current = true
    setIsPending(true)
    try {
      return await actionRef.current(...args)
    } catch (error) {
      const { onError, rethrow } = optionsRef.current
      onError?.(error)
      if (rethrow ?? !onError) throw error
      return undefined
    } finally {
      pendingRef.current = false
      setIsPending(false)
    }
  }, [])

  return { isPending, run }
}
