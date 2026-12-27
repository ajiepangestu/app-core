'use client'

import React, { useEffect, useRef } from 'react'

export interface SignOutMessageProps {
  onLogout: () => Promise<void>
  onDone: () => void
  title?: string
  description?: string
}

export function SignOutMessage({
  onLogout,
  onDone,
  title = 'Keluar Sistem...',
  description = 'Anda telah berhasil keluar dari sistem. Terima kasih telah menggunakan aplikasi kami.',
}: SignOutMessageProps) {
  const hasLoggedOut = useRef(false)

  useEffect(() => {
    if (hasLoggedOut.current) return
    hasLoggedOut.current = true

    void onLogout().finally(() => {
      onDone()
    })
  }, [onLogout, onDone])

  return (
    <div className="flex w-full flex-1 flex-col lg:w-1/2">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
        <div>
          <div className="mb-5 sm:mb-8">
            <h1 className="text-title-sm sm:text-title-md mb-2 font-semibold text-gray-800">{title}</h1>
            <p className="text-sm text-gray-500">{description}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SignOutMessage
