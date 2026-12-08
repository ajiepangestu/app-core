'use client'

import { useEffect, useState } from 'react'
import type { FetchWithAuthParams } from '../lib/fetcher.js'

const resolveMediaUrl = (source: string) => {
  let clean = source.trim()
  if (clean.startsWith('[') && clean.endsWith(']')) {
    try {
      const parsed: unknown = JSON.parse(clean)
      if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'string') {
        clean = parsed[0]
      }
    } catch {}
  }
  if (/^https?:\/\//i.test(clean)) {
    const parsed = new URL(clean)
    if (!parsed.pathname.startsWith('/media/')) throw new Error('Protected media URL is invalid')
    return `${parsed.pathname}${parsed.search}`
  }
  const parsed = new URL(clean, 'https://app.internal')
  if (!parsed.pathname.startsWith('/media/')) throw new Error('Protected media URL is invalid')
  return `${parsed.pathname}${parsed.search}`
}

export type ProtectedMediaFetcher = (params: FetchWithAuthParams) => Promise<Response>

/**
 * Factory creating a hook that fetches protected `/media/*` resources via `fetchWithAuth`
 * and manages an object URL lifecycle.
 */
export function createUseProtectedMediaUrl(fetchWithAuth: ProtectedMediaFetcher) {
  return function useProtectedMediaUrl(source?: string | null) {
    const [objectUrl, setObjectUrl] = useState<string | null>(null)

    useEffect(() => {
      if (!source) {
        setObjectUrl(null)
        return
      }
      if (source.startsWith('blob:') || source.startsWith('data:')) {
        setObjectUrl(source)
        return
      }

      let active = true
      let createdUrl: string | null = null

      let mediaUrl: string
      try {
        mediaUrl = resolveMediaUrl(source)
      } catch {
        setObjectUrl(null)
        return () => {
          active = false
        }
      }

      fetchWithAuth({ url: mediaUrl })
        .then(async (response) => {
          if (!response.ok) {
            throw new Error(`Unable to load protected media (${response.status})`)
          }
          const blob = await response.blob()
          if (!active) return
          createdUrl = URL.createObjectURL(blob)
          setObjectUrl(createdUrl)
        })
        .catch(() => {
          if (active) setObjectUrl(null)
        })

      return () => {
        active = false
        if (createdUrl) URL.revokeObjectURL(createdUrl)
      }
    }, [source])

    return objectUrl
  }
}
