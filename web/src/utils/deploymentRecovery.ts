const ENV_APP_SLUG =
  typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_APP_SLUG?.trim()
    ? process.env.NEXT_PUBLIC_APP_SLUG.trim()
    : 'app'
export const CHUNK_RELOAD_STORAGE_KEY = `${ENV_APP_SLUG}_deployment_reload_at`
export const CHUNK_RELOAD_COOLDOWN_MS = 15_000

const CHUNK_ERROR_PATTERNS = [
  /ChunkLoadError/i,
  /Loading chunk .+ failed/i,
  /Loading CSS chunk .+ failed/i,
  /Failed to fetch dynamically imported module/i,
  /Importing a module script failed/i,
  /Unable to preload CSS/i,
]

function extractErrorDetails(error: unknown): { name: string; message: string } {
  if (typeof error === 'string') {
    return { name: '', message: error }
  }
  if (error && typeof error === 'object') {
    const record = error as { name?: unknown; message?: unknown }
    return {
      name: typeof record.name === 'string' ? record.name : '',
      message: typeof record.message === 'string' ? record.message : '',
    }
  }
  return { name: '', message: '' }
}

/**
 * Returns true when an error indicates stale or missing Next.js build assets
 * after a deployment update.
 */
export function isChunkLoadError(error: unknown): boolean {
  const { name, message } = extractErrorDetails(error)
  if (name === 'ChunkLoadError') {
    return true
  }
  return CHUNK_ERROR_PATTERNS.some((pattern) => pattern.test(message))
}

/**
 * Returns true when a resource error event originates from a Next.js static
 * script or stylesheet element.
 */
export function isNextStaticAssetElement(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') {
    return false
  }
  const element = target as { tagName?: unknown; src?: unknown; href?: unknown; rel?: unknown }
  const tagName = typeof element.tagName === 'string' ? element.tagName.toUpperCase() : ''

  if (tagName === 'SCRIPT' && typeof element.src === 'string') {
    return element.src.includes('/_next/static/')
  }
  if (tagName === 'LINK' && typeof element.href === 'string') {
    const rel = typeof element.rel === 'string' ? element.rel.toLowerCase() : ''
    return rel === 'stylesheet' && element.href.includes('/_next/static/')
  }
  return false
}

export type DeploymentReloadOptions = {
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null
  storageKey?: string
  now?: () => number
  onReload?: () => void
  isOnline?: () => boolean
}

/**
 * Triggers a hard page reload when stale deployment assets fail to load,
 * guarded by a session cooldown to prevent infinite reload loops.
 */
export function tryDeploymentReload(options: DeploymentReloadOptions = {}): boolean {
  const isOnline = options.isOnline ?? (() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false))
  if (!isOnline()) {
    return false
  }

  const now = options.now ?? (() => Date.now())
  const currentTime = now()
  const storageKey = options.storageKey ?? CHUNK_RELOAD_STORAGE_KEY
  const storage =
    options.storage !== undefined ? options.storage : typeof window !== 'undefined' ? window.sessionStorage : null

  if (storage) {
    try {
      const rawLastReload = storage.getItem(storageKey)
      const lastReloadAt = rawLastReload ? Number(rawLastReload) : 0
      if (Number.isFinite(lastReloadAt) && lastReloadAt > 0 && currentTime - lastReloadAt < CHUNK_RELOAD_COOLDOWN_MS) {
        return false
      }
      storage.setItem(storageKey, String(currentTime))
    } catch {
      // Ignore storage access errors in restricted browser contexts.
    }
  }

  if (options.onReload) {
    options.onReload()
    return true
  }

  if (typeof window !== 'undefined') {
    window.location.reload()
    return true
  }

  return false
}

/**
 * Registers global listeners to automatically recover from stale Next.js chunks
 * and stylesheets after a deployment update.
 */
export function installDeploymentRecoveryListeners(options: DeploymentReloadOptions = {}): () => void {
  if (typeof window === 'undefined') {
    return () => {}
  }

  const handleWindowError = (event: Event) => {
    if (isNextStaticAssetElement(event.target)) {
      tryDeploymentReload(options)
      return
    }
    if ('error' in event && isChunkLoadError((event as ErrorEvent).error ?? (event as ErrorEvent).message)) {
      tryDeploymentReload(options)
    }
  }

  const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
    if (isChunkLoadError(event.reason)) {
      tryDeploymentReload(options)
    }
  }

  window.addEventListener('error', handleWindowError, true)
  window.addEventListener('unhandledrejection', handleUnhandledRejection)

  return () => {
    window.removeEventListener('error', handleWindowError, true)
    window.removeEventListener('unhandledrejection', handleUnhandledRejection)
  }
}
