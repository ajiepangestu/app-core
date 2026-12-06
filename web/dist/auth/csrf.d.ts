export declare function createCsrfToken(secret: string, sessionBinding: string): string;
export declare function verifyCsrfToken(secret: string, token: string, sessionBinding: string): boolean;
export declare function isSameOriginRequest(requestUrl: string, origin: string | null, forwardedHost?: string | null, forwardedProto?: string | null): boolean;
