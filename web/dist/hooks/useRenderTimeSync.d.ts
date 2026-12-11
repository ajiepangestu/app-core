export interface UseRenderTimeSyncParams {
    /** Values that determine when synchronization must run again. */
    dependencies: readonly unknown[];
    /** Allows callers to record dependency changes without synchronizing while closed or inactive. */
    isEnabled?: boolean;
    /** Set to false when synchronization must only run for changes after the initial render. */
    isInitialSyncEnabled?: boolean;
    /** Synchronize local state during the current render pass. */
    onSync: () => void;
}
/**
 * Runs render-time synchronization on the initial mount and whenever dependencies change.
 *
 * This replaces the initialization guarantee of a mount effect without relying on an
 * undefined sentinel. The enabled state is tracked as part of the snapshot, so moving
 * from disabled to enabled also triggers synchronization. Set isInitialSyncEnabled to
 * false for change-only synchronization that must preserve the initial render as-is.
 */
export declare function useRenderTimeSync({ dependencies, isEnabled, isInitialSyncEnabled, onSync, }: UseRenderTimeSyncParams): void;
