import type { FetchWithAuthParams, QueryPrimitive } from './fetcher.js';
export type OrvalRequestOptions = RequestInit & {
    params?: Record<string, QueryPrimitive>;
};
export declare function createOrvalFetcher(fetchWithAuth: (params: FetchWithAuthParams) => Promise<Response>): <T>(url: string, options: OrvalRequestOptions) => Promise<T>;
