export type SwrMutateFn = (
  matcher: (key: unknown) => boolean,
  data?: unknown,
  opts?: { revalidate?: boolean },
) => Promise<unknown>

export function getApiKeyUrl(key: unknown): string | null {
  if (typeof key === 'string') return key
  if (Array.isArray(key) && typeof key[0] === 'string') return key[0]
  return null
}

export async function revalidateApiPrefixes(mutate: SwrMutateFn, prefixes: string[]) {
  await Promise.all(
    prefixes.map((prefix) =>
      mutate(
        (key) => {
          const url = getApiKeyUrl(key)
          return url !== null && url.startsWith(prefix)
        },
        undefined,
        { revalidate: true },
      ),
    ),
  )
}
