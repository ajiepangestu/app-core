import type { NextConfig } from 'next'

export interface SecurityHeaderOptions {
  isDevelopment: boolean
  permissionsPolicy?: string
}

export function createSecurityHeaders({
  isDevelopment,
  permissionsPolicy = 'camera=(), geolocation=(), microphone=()',
}: SecurityHeaderOptions) {
  return [
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
    { key: 'Permissions-Policy', value: permissionsPolicy },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    ...(isDevelopment ? [] : [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }]),
  ]
}

export interface AppNextConfigOptions {
  featurePackages?: string[]
  remoteImageHosts?: Array<{ protocol: 'http' | 'https'; hostname: string }>
  permissionsPolicy?: string
  reactCompiler?: boolean
}

export function createAppNextConfig(options: AppNextConfigOptions = {}): NextConfig {
  const securityHeaders = createSecurityHeaders({
    isDevelopment: process.env.NODE_ENV === 'development',
    permissionsPolicy: options.permissionsPolicy,
  })

  const optimizePackageImports = [
    'react-icons',
    '@/components/auth',
    '@/components/charts',
    '@/components/common',
    '@/components/form',
    '@/components/layout',
    '@/components/notifications',
    '@/components/tables',
    '@/components/ui',
    ...(options.featurePackages ?? []),
    '@/hooks',
    '@/locales',
  ]

  const remotePatterns = options.remoteImageHosts ?? [{ protocol: 'http' as const, hostname: 'localhost' }]

  return {
    output: 'standalone',
    compress: false,
    deploymentId: process.env.NEXT_PUBLIC_APP_VERSION || process.env.GIT_COMMIT_SHA,
    poweredByHeader: false,
    reactStrictMode: true,
    reactCompiler: options.reactCompiler ?? true,
    transpilePackages: ['@ajiepangestu/web-core'],
    experimental: {
      optimizePackageImports,
    },
    async headers() {
      return [
        {
          source: '/:path*',
          headers: securityHeaders,
        },
        {
          source: '/sw.js',
          headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }],
        },
        {
          source: '/manifest.json',
          headers: [{ key: 'Cache-Control', value: 'no-cache, must-revalidate' }],
        },
      ]
    },
    images: {
      remotePatterns,
    },
  }
}
