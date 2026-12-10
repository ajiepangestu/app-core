'use client'

import { useState } from 'react'

interface RenderTimeSyncSnapshot {
  dependencies: readonly unknown[]
  isEnabled: boolean
}

export interface UseRenderTimeSyncParams {
  /** Values that determine when synchronization must run again. */
  dependencies: readonly unknown[]
  /** Allows callers to record dependency changes without synchronizing while closed or inactive. */
  isEnabled?: boolean
  /** Set to false when synchronization must only run for changes after the initial render. */
  isInitialSyncEnabled?: boolean
  /** Synchronize local state during the current render pass. */
  onSync: () => void
}

function areDependenciesEqual(
  previousDependencies: readonly unknown[],
  nextDependencies: readonly unknown[],
): boolean {
  if (previousDependencies.length !== nextDependencies.length) return false
  return nextDependencies.every((dependency, index) => Object.is(dependency, previousDependencies[index]))
}

/**
 * Runs render-time synchronization on the initial mount and whenever dependencies change.
 *
 * This replaces the initialization guarantee of a mount effect without relying on an
 * undefined sentinel. The enabled state is tracked as part of the snapshot, so moving
 * from disabled to enabled also triggers synchronization. Set isInitialSyncEnabled to
 * false for change-only synchronization that must preserve the initial render as-is.
 */
export function useRenderTimeSync({
  dependencies,
  isEnabled = true,
  isInitialSyncEnabled = true,
  onSync,
}: UseRenderTimeSyncParams): void {
  const [previousSnapshot, setPreviousSnapshot] = useState<RenderTimeSyncSnapshot | null>(() =>
    isInitialSyncEnabled
      ? null
      : {
          dependencies: [...dependencies],
          isEnabled,
        },
  )

  const isSynchronizationRequired =
    previousSnapshot === null ||
    previousSnapshot.isEnabled !== isEnabled ||
    !areDependenciesEqual(previousSnapshot.dependencies, dependencies)

  if (!isSynchronizationRequired) return

  setPreviousSnapshot({
    dependencies: [...dependencies],
    isEnabled,
  })

  if (isEnabled) {
    onSync()
  }
}
