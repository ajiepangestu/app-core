export interface LoadingOverlayProps {
  message?: string
  className?: string
}

export function LoadingOverlay({ message = 'Memuat...', className }: LoadingOverlayProps) {
  return (
    <div
      className={
        className ??
        'absolute inset-0 z-20 flex items-start justify-center pt-8 bg-white/40 backdrop-blur-[2px] dark:bg-gray-950/40'
      }
    >
      <div className="flex items-center gap-2 rounded-xl bg-white px-4 py-2 shadow-lg border border-gray-200 dark:border-gray-800 dark:bg-gray-900">
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-brand-500" />
        <span className="text-xs font-medium text-gray-700 dark:text-gray-200">{message}</span>
      </div>
    </div>
  )
}

export default LoadingOverlay
