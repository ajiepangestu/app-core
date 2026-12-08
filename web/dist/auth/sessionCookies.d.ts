export declare const CSRF_HEADER = "X-CSRF-Token";
export declare const isSafeMethod: (method: string) => boolean;
export declare function readCookie(name: string, cookieHeader?: string): string | null;
export interface SessionCookieNames {
    ACCESS_TOKEN_COOKIE: string;
    REFRESH_TOKEN_COOKIE: string;
    CSRF_TOKEN_COOKIE: string;
    USER_INFO_COOKIE: string;
}
export declare function createSessionCookieNames(prefix: string): SessionCookieNames;
export declare function getDefaultSessionCookieNames(): SessionCookieNames;
