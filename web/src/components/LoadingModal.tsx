'use client'

import React from 'react'
import { useLoading } from '../context/LoadingContext.js'
import { LoadingOverlay } from './LoadingOverlay.js'

export interface LoadingModalProps {
  message?: string
  className?: string
  overlay?: React.ReactNode
}

export function LoadingModal({ message, className, overlay }: LoadingModalProps) {
  const { isLoading } = useLoading()

  if (!isLoading) return null

  return <>{overlay ?? <LoadingOverlay message={message} className={className} />}</>
}

export default LoadingModal
