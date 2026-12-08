'use client'

import { useEffect, useState } from 'react'

/** Delays showing a loading indicator so fast responses (<150ms) feel instantaneous. */
export function useDelayedLoading(isLoading: boolean, delayMs = 150): boolean {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!isLoading) {
      setVisible(false)
      return
    }
    const timer = setTimeout(() => {
      setVisible(true)
    }, delayMs)
    return () => clearTimeout(timer)
  }, [isLoading, delayMs])

  return visible
}
