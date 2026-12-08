export interface FocusRevalidatorOptions {
    deps: string[];
    invalidate: (dep: string) => Promise<void>;
    minIntervalMs?: number;
}
export declare function installFocusRevalidator(options: FocusRevalidatorOptions): () => void;
