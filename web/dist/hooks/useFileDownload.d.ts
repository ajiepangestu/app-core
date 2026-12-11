import { type UseAsyncActionOptions } from './useAsyncAction.js';
export type UseFileDownloadOptions = UseAsyncActionOptions;
export interface UseFileDownloadResult<Key> {
    isDownloading: boolean;
    activeKey: Key | null;
    download: (task: () => Promise<void>, key?: Key) => Promise<void>;
}
/**
 * Serializes client-side file downloads and exposes the active row key for
 * per-row spinners. The actual blob saving stays in `utils/download`.
 */
export declare function useFileDownload<Key = string>(options?: UseFileDownloadOptions): UseFileDownloadResult<Key>;
