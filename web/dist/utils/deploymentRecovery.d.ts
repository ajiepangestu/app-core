export declare const CHUNK_RELOAD_STORAGE_KEY = "app_deployment_reload_at";
export declare const CHUNK_RELOAD_COOLDOWN_MS = 15000;
/**
 * Returns true when an error indicates stale or missing Next.js build assets
 * after a deployment update.
 */
export declare function isChunkLoadError(error: unknown): boolean;
/**
 * Returns true when a resource error event originates from a Next.js static
 * script or stylesheet element.
 */
export declare function isNextStaticAssetElement(target: EventTarget | null): boolean;
export type DeploymentReloadOptions = {
    storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
    storageKey?: string;
    now?: () => number;
    onReload?: () => void;
    isOnline?: () => boolean;
};
/**
 * Triggers a hard page reload when stale deployment assets fail to load,
 * guarded by a session cooldown to prevent infinite reload loops.
 */
export declare function tryDeploymentReload(options?: DeploymentReloadOptions): boolean;
/**
 * Registers global listeners to automatically recover from stale Next.js chunks
 * and stylesheets after a deployment update.
 */
export declare function installDeploymentRecoveryListeners(options?: DeploymentReloadOptions): () => void;
