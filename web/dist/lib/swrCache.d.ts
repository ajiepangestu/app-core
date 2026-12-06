export type SwrMutateFn = (matcher: (key: unknown) => boolean, data?: unknown, opts?: {
    revalidate?: boolean;
}) => Promise<unknown>;
export declare function getApiKeyUrl(key: unknown): string | null;
export declare function revalidateApiPrefixes(mutate: SwrMutateFn, prefixes: string[]): Promise<void>;
