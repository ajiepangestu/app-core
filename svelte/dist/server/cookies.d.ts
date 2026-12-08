export interface CookieNames {
    accessToken: string;
    refreshToken: string;
    csrfToken: string;
    userInfo: string;
}
export declare const CSRF_HEADER = "X-CSRF-Token";
export declare function isSafeMethod(method: string): boolean;
export declare function maxAgeFromExpiresAt(expiresAt: number, nowSeconds?: number): number;
