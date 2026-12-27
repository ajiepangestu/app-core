import React from 'react'
import Badge, { type BadgeSize, type BadgeTone } from '../ui/Badge.js'

export interface RoleBadgeConfig {
  label: string
  tone: BadgeTone
}

export interface RoleIndicatorProps {
  role: string
  roleMap?: Record<string, RoleBadgeConfig>
  fallbackLabel?: string
  fallbackTone?: BadgeTone
  size?: BadgeSize
  className?: string
}

export function RoleIndicator({
  role,
  roleMap = {},
  fallbackLabel,
  fallbackTone = 'neutral',
  size = 'xs',
  className = '',
}: RoleIndicatorProps) {
  const config = roleMap[role] ?? {
    label: fallbackLabel ?? (role || 'User'),
    tone: fallbackTone,
  }

  return (
    <Badge tone={config.tone} size={size} className={className}>
      {config.label}
    </Badge>
  )
}

export default RoleIndicator
