import type { Cookies } from '@sveltejs/kit';
export declare class ProblemError extends Error {
    status: number;
    problem: Record<string, unknown>;
    constructor(status: number, problem: Record<string, unknown>);
}
export interface RequestEventLike {
    request: Request;
    cookies: Cookies;
    locals: {
        accessToken?: string;
        refreshToken?: string;
    };
}
export interface CreateServerFetcherOptions {
    getBaseUrls: () => string[];
    getRequestEvent: () => RequestEventLike;
    trustedIpHeader?: () => string | undefined;
    onRefresh?: (cookies: Cookies) => Promise<string | undefined>;
    fetchImpl?: typeof fetch;
}
export declare function createServerFetcher(options: CreateServerFetcherOptions): <T>(url: string, init?: RequestInit) => Promise<T>;
