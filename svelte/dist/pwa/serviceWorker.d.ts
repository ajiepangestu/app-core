export interface ServiceWorkerOptions {
    version: string;
    assets: string[];
    immutable: string[];
    defaultUrl?: string;
}
export declare function createServiceWorker(options: ServiceWorkerOptions): void;
