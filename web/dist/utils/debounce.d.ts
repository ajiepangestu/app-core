export type DebouncedFunction<Args extends unknown[]> = ((...args: Args) => void) & {
    cancel: () => void;
};
/**
 * Delays invoking `fn` until `delayMs` milliseconds have elapsed since the last call.
 */
export declare function debounce<Args extends unknown[]>(fn: (...args: Args) => void, delayMs: number): DebouncedFunction<Args>;
