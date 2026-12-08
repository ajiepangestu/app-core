'use client'

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

export interface PushDeviceMetadata {
  deviceId: string
  deviceType: string
  deviceName: string
  browser: string
  os: string
  userAgent: string
}

export interface PushSubscriptionPayload {
  endpoint: string
  keys: {
    p256dh: string
    auth: string
  }
  device_id: string
  device_type: string
  device_name: string
  browser: string
  os: string
  user_agent: string
}

export interface PWAContextType {
  isInstallable: boolean
  isInstalled: boolean
  isIOS: boolean
  showIOSInstallGuide: boolean
  setShowIOSInstallGuide: (show: boolean) => void
  showDesktopInstallGuide: boolean
  setShowDesktopInstallGuide: (show: boolean) => void
  installApp: () => Promise<void>
  subscribeToPush: () => Promise<void>
  syncPushSubscriptionSilently: () => Promise<void>
  unsubscribeFromPush: () => Promise<void>
  isSubscribed: boolean
  permission: NotificationPermission | 'unsupported'
  showPermissionPrompt: boolean
  dismissPermissionPrompt: () => void
}

export interface PWAProviderProps {
  children: React.ReactNode
  vapidPublicKey?: string
  bannerDismissedKey?: string
  deferredPromptWindowKey?: string
  swPath?: string
  getDeviceMetadata: () => PushDeviceMetadata
  onRegisterSubscription: (payload: PushSubscriptionPayload) => Promise<void>
  onUnregisterSubscription: (endpoint: string) => Promise<void>
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const PWAContext = createContext<PWAContextType | undefined>(undefined)

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')

  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

function decodeVapidPublicKey(configuredKey?: string) {
  const trimmed = configuredKey?.trim()
  if (!trimmed) {
    throw new Error('NEXT_PUBLIC_VAPID_PUBLIC_KEY is not configured')
  }
  const decodedKey = urlBase64ToUint8Array(trimmed)
  if (decodedKey.length !== 65 || decodedKey[0] !== 0x04) {
    throw new Error('NEXT_PUBLIC_VAPID_PUBLIC_KEY is invalid')
  }
  return decodedKey
}

function arrayBuffersEqual(left: ArrayBuffer | null, right: Uint8Array) {
  if (!left) return false
  const leftBytes = new Uint8Array(left)
  return leftBytes.length === right.length && leftBytes.every((value, index) => value === right[index])
}

const encodeBase64 = (buffer: ArrayBuffer) => {
  return btoa(
    Array.from(new Uint8Array(buffer))
      .map((val) => String.fromCharCode(val))
      .join(''),
  )
}

const DEFAULT_APP_SLUG = (process.env.NEXT_PUBLIC_APP_SLUG || 'app').trim() || 'app'

export function PWAProvider({
  children,
  vapidPublicKey,
  bannerDismissedKey = `${DEFAULT_APP_SLUG}_notif_banner_dismissed`,
  deferredPromptWindowKey = `__${DEFAULT_APP_SLUG}_deferred_prompt`,
  swPath = '/sw.js',
  getDeviceMetadata,
  onRegisterSubscription,
  onUnregisterSubscription,
}: PWAProviderProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isInstallable, setIsInstallable] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [showIOSInstallGuide, setShowIOSInstallGuide] = useState(false)
  const [showDesktopInstallGuide, setShowDesktopInstallGuide] = useState(false)
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default')
  const [showPermissionPrompt, setShowPermissionPrompt] = useState(false)

  useEffect(() => {
    const win = window as unknown as Record<string, unknown>
    if (typeof window !== 'undefined' && win[deferredPromptWindowKey]) {
      setDeferredPrompt(win[deferredPromptWindowKey] as BeforeInstallPromptEvent)
    }

    const isIOSDevice =
      typeof window !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))
    setIsIOS(isIOSDevice)

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)

    if (isStandalone) {
      setIsInstalled(true)
      setIsInstallable(false)
    } else {
      setIsInstalled(false)
      setIsInstallable(true)
    }

    if (isIOSDevice && !isStandalone) {
      setPermission('unsupported')
      const dismissed = localStorage.getItem(bannerDismissedKey)
      if (!dismissed) {
        const timer = setTimeout(() => setShowPermissionPrompt(true), 1200)
        return () => clearTimeout(timer)
      }
      setShowPermissionPrompt(false)
    } else if (typeof window !== 'undefined' && 'Notification' in window) {
      const currentPerm = Notification.permission
      setPermission(currentPerm)
      const dismissed = localStorage.getItem(bannerDismissedKey)
      if (currentPerm === 'default' && !dismissed) {
        const timer = setTimeout(() => setShowPermissionPrompt(true), 1200)
        return () => clearTimeout(timer)
      }
      setShowPermissionPrompt(false)
    } else {
      setPermission('unsupported')
      setShowPermissionPrompt(false)
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setIsInstallable(true)
    }

    const handleAppInstalled = () => {
      setIsInstalled(true)
      setIsInstallable(false)
      setDeferredPrompt(null)
      setShowIOSInstallGuide(false)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    let serviceWorkerRegistration: ServiceWorkerRegistration | null = null
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && serviceWorkerRegistration) {
        serviceWorkerRegistration.update().catch(() => {})
      }
    }

    if ('serviceWorker' in navigator && 'PushManager' in window) {
      navigator.serviceWorker
        .register(swPath, { updateViaCache: 'none' })
        .then((reg) => {
          serviceWorkerRegistration = reg
          reg.pushManager.getSubscription().then((sub) => {
            setIsSubscribed(!!sub)
          })
        })
        .catch((err) => {
          console.error('Service worker registration failed:', err)
        })
      document.addEventListener('visibilitychange', handleVisibilityChange)
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [bannerDismissedKey, deferredPromptWindowKey, swPath])

  const installApp = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      if (outcome === 'accepted') {
        setIsInstalled(true)
        setIsInstallable(false)
      }
      setDeferredPrompt(null)
      return
    }

    if (isIOS && !isInstalled) {
      setShowIOSInstallGuide(true)
      return
    }

    if (!isInstalled) {
      setShowDesktopInstallGuide(true)
    }
  }

  const dismissPermissionPrompt = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(bannerDismissedKey, 'true')
    }
    setShowPermissionPrompt(false)
  }

  const inFlightPushSyncRef = useRef<Promise<void> | null>(null)

  const registerCurrentPushSubscription = useCallback(async () => {
    const reg = await navigator.serviceWorker.ready
    const applicationServerKey = decodeVapidPublicKey(vapidPublicKey)
    let existingSub = await reg.pushManager.getSubscription()

    if (existingSub && !arrayBuffersEqual(existingSub.options.applicationServerKey, applicationServerKey)) {
      await existingSub.unsubscribe()
      existingSub = null
    }

    const sub =
      existingSub ??
      (await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      }))

    const p256dh = sub.getKey('p256dh')
    const auth = sub.getKey('auth')

    if (!p256dh || !auth) {
      throw new Error('Failed to retrieve keys from push subscription')
    }

    const meta = getDeviceMetadata()
    await onRegisterSubscription({
      endpoint: sub.endpoint,
      keys: {
        p256dh: encodeBase64(p256dh),
        auth: encodeBase64(auth),
      },
      device_id: meta.deviceId,
      device_type: meta.deviceType,
      device_name: meta.deviceName,
      browser: meta.browser,
      os: meta.os,
      user_agent: meta.userAgent,
    })

    setIsSubscribed(true)
  }, [getDeviceMetadata, onRegisterSubscription, vapidPublicKey])

  const runExclusivePushRegistration = useCallback(async (task: () => Promise<void>) => {
    if (inFlightPushSyncRef.current) {
      return inFlightPushSyncRef.current
    }
    const promise = task().finally(() => {
      inFlightPushSyncRef.current = null
    })
    inFlightPushSyncRef.current = promise
    return promise
  }, [])

  const subscribeToPush = useCallback(async () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(bannerDismissedKey, 'true')
    }
    setShowPermissionPrompt(false)

    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      console.warn('Push notifications not supported on this browser')
      return
    }

    await runExclusivePushRegistration(async () => {
      try {
        const currentPermission = await Notification.requestPermission()
        setPermission(currentPermission)
        setShowPermissionPrompt(false)

        if (currentPermission !== 'granted') {
          console.warn('Notification permission not granted')
          return
        }

        await registerCurrentPushSubscription()
      } catch (err) {
        console.error('Error subscribing to push notifications:', err)
      }
    })
  }, [bannerDismissedKey, registerCurrentPushSubscription, runExclusivePushRegistration])

  const syncPushSubscriptionSilently = useCallback(async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return

    await runExclusivePushRegistration(async () => {
      try {
        await registerCurrentPushSubscription()
      } catch (err) {
        console.error('Error syncing push subscription silently:', err)
      }
    })
  }, [registerCurrentPushSubscription, runExclusivePushRegistration])

  const unsubscribeFromPush = async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return

    try {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()

      if (sub) {
        await sub.unsubscribe()
        await onUnregisterSubscription(sub.endpoint)
      }

      setIsSubscribed(false)
    } catch (err) {
      console.error('Error unsubscribing from push notifications:', err)
    }
  }

  return (
    <PWAContext.Provider
      value={{
        isInstallable,
        isInstalled,
        isIOS,
        showIOSInstallGuide,
        setShowIOSInstallGuide,
        showDesktopInstallGuide,
        setShowDesktopInstallGuide,
        installApp,
        subscribeToPush,
        syncPushSubscriptionSilently,
        unsubscribeFromPush,
        isSubscribed,
        permission,
        showPermissionPrompt,
        dismissPermissionPrompt,
      }}
    >
      {children}
    </PWAContext.Provider>
  )
}

export function usePWA() {
  const context = useContext(PWAContext)
  if (!context) {
    throw new Error('usePWA must be used within PWAProvider')
  }
  return context
}
