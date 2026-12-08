export interface DeviceMetadata {
  deviceId: string
  deviceType: 'mobile' | 'tablet' | 'desktop'
  deviceName: string
  browser: string
  os: string
  userAgent: string
}

const ENV_APP_SLUG =
  typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_APP_SLUG?.trim()
    ? process.env.NEXT_PUBLIC_APP_SLUG.trim()
    : 'app'
const DEFAULT_PUSH_DEVICE_ID_KEY = `${ENV_APP_SLUG}_push_device_id`

interface NavigatorWithUAData extends Navigator {
  userAgentData?: {
    platform?: string
    mobile?: boolean
    brands?: Array<{ brand: string; version: string }>
  }
}

function getOrCreatePushDeviceId(storageKey: string): string {
  if (typeof window === 'undefined') return ''
  try {
    const existing = window.localStorage.getItem(storageKey)?.trim()
    if (existing) return existing
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
    window.localStorage.setItem(storageKey, generated)
    return generated
  } catch {
    return ''
  }
}

export function getDeviceMetadata(storageKey = DEFAULT_PUSH_DEVICE_ID_KEY): DeviceMetadata {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      deviceId: '',
      deviceType: 'desktop',
      deviceName: 'Desktop Web',
      browser: 'Unknown',
      os: 'Unknown',
      userAgent: '',
    }
  }

  const nav = navigator as NavigatorWithUAData
  const ua = nav.userAgent || ''
  const uaData = nav.userAgentData
  const uaDataPlatform = (uaData?.platform || '').toLowerCase()
  const platform = nav.platform || ''
  const isTouch = (nav.maxTouchPoints && nav.maxTouchPoints > 0) || 'ontouchstart' in window
  const screenMin =
    window.screen && window.screen.width && window.screen.height
      ? Math.min(window.screen.width, window.screen.height)
      : window.innerWidth || 1024

  let os = 'Unknown OS'
  let deviceType: 'mobile' | 'tablet' | 'desktop' = 'desktop'
  let browser = 'Unknown Browser'

  const isIOSHint =
    /iPad|iPhone|iPod/i.test(ua) || (platform === 'MacIntel' && nav.maxTouchPoints > 1) || uaDataPlatform === 'ios'
  const isAndroidHint = /Android/i.test(ua) || uaDataPlatform === 'android'

  if (isIOSHint) {
    const isIPad = /iPad/i.test(ua) || (platform === 'MacIntel' && nav.maxTouchPoints > 1 && screenMin >= 600)
    os = isIPad ? 'iPadOS' : 'iOS'
    deviceType = isIPad ? 'tablet' : 'mobile'
  } else if (isAndroidHint) {
    os = 'Android'
    deviceType = uaData?.mobile === true || /Mobile/i.test(ua) || screenMin <= 640 ? 'mobile' : 'tablet'
  } else if (/Windows/i.test(ua) || uaDataPlatform === 'windows') {
    os = 'Windows'
    deviceType = 'desktop'
  } else if (/Macintosh|Mac OS X/i.test(ua) || uaDataPlatform === 'macos') {
    os = 'macOS'
    deviceType = 'desktop'
  } else if (/CrOS/i.test(ua) || uaDataPlatform === 'chrome os' || uaDataPlatform === 'chromeos') {
    os = 'ChromeOS'
    deviceType = 'desktop'
  } else if (/Linux/i.test(ua) || uaDataPlatform === 'linux') {
    if (uaData?.mobile || /arm|aarch64/i.test(platform) || (isTouch && screenMin <= 1024)) {
      os = 'Android'
      deviceType = uaData?.mobile || screenMin <= 640 ? 'mobile' : 'tablet'
    } else {
      os = 'Linux'
      deviceType = 'desktop'
    }
  }

  if (deviceType === 'desktop' && isTouch) {
    const width = window.innerWidth || screenMin
    if (width <= 640) {
      deviceType = 'mobile'
    } else if (width <= 1024) {
      deviceType = 'tablet'
    }
  }

  if (/SamsungBrowser\//i.test(ua)) {
    browser = 'Samsung Internet'
  } else if (/Edg(A|iOS)?\//i.test(ua)) {
    browser = 'Edge'
  } else if (/OPR\/|Opera\//i.test(ua)) {
    browser = 'Opera'
  } else if (/Chrome\/|CriOS\//i.test(ua) || uaData?.brands?.some((b) => /Chrome|Chromium/i.test(b.brand))) {
    browser = 'Chrome'
  } else if (/Firefox\/|FxiOS\//i.test(ua)) {
    browser = 'Firefox'
  } else if (/Safari\//i.test(ua)) {
    browser = 'Safari'
  }

  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)

  const mode = isStandalone ? 'PWA' : 'Browser'
  const deviceName = `${os} (${browser} ${mode})`

  return {
    deviceId: getOrCreatePushDeviceId(storageKey),
    deviceType,
    deviceName,
    browser,
    os,
    userAgent: ua,
  }
}
