import type { FetchWithAuthParams } from '../lib/fetcher.js';
export type ProtectedMediaFetcher = (params: FetchWithAuthParams) => Promise<Response>;
/**
 * Factory creating a hook that fetches protected `/media/*` resources via `fetchWithAuth`
 * and manages an object URL lifecycle.
 */
export declare function createUseProtectedMediaUrl(fetchWithAuth: ProtectedMediaFetcher): (source?: string | null) => string | null;
