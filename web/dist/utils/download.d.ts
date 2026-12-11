export interface DownloadableResponse {
    status: number;
    data: unknown;
    headers: Headers;
}
export declare function getDownloadFilename(headers: Headers, fallback: string): string;
export declare function saveBlob(blob: Blob, filename: string): void;
/** Saves an Orval-style binary response after checking its HTTP status. */
export declare function saveDownloadResponse(response: DownloadableResponse, fallbackFilename: string): void;
