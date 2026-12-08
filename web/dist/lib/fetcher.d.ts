export type QueryPrimitive = string | number | boolean;
export type FetchWithAuthParams = Omit<RequestInit, 'body' | 'headers' | 'method'> & {
    url: string;
    method?: string;
    params?: Record<string, QueryPrimitive>;
    body?: BodyInit | Record<string, unknown> | null;
    headers?: HeadersInit;
};
export interface CreateFetchWithAuthOptions {
    csrfCookieName: string;
    loginPath?: string;
    onUnauthorized?: () => void;
}
export declare function createFetchWithAuth({ csrfCookieName, loginPath, onUnauthorized, }: CreateFetchWithAuthOptions): ({ url, method, params, body, headers, ...requestOptions }: FetchWithAuthParams) => Promise<Response>;
