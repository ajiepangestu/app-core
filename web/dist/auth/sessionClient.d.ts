export declare function createSessionRequest(csrfCookieName: string, endpoint?: string): (method: "POST" | "DELETE", body?: unknown) => Promise<Response>;
