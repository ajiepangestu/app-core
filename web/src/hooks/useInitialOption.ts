'use client'

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'

/**
 * Keeps a select value in sync with an asynchronously resolved initial option.
 * The resolved option is applied once, so later user selections are not overwritten.
 */
export function useInitialOption<Option>(
  resolvedOption: Option | null | undefined,
): [Option | null, Dispatch<SetStateAction<Option | null>>] {
  const [selectedOption, setSelectedOption] = useState<Option | null>(null)
  const initializedRef = useRef(false)

  useEffect(() => {
    if (!resolvedOption || initializedRef.current) return
    initializedRef.current = true
    setSelectedOption(resolvedOption)
  }, [resolvedOption])

  return [selectedOption, setSelectedOption]
}
