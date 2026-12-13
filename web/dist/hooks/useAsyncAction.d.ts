export interface UseAsyncActionOptions {
    /** Called when the action rejects. When omitted, the error is rethrown. */
    onError?: (error: unknown) => void;
    /** Force rethrowing after onError. Defaults to `true` when onError is omitted. */
    rethrow?: boolean;
}
export interface UseAsyncActionResult<Args extends unknown[], Result> {
    isPending: boolean;
    run: (...args: Args) => Promise<Result | undefined>;
}
/**
 * Wraps an async action with a stable pending flag and prevents concurrent runs.
 * UI-specific error reporting stays in the caller through `onError`.
 */
export declare function useAsyncAction<Args extends unknown[], Result>(action: (...args: Args) => Promise<Result>, options?: UseAsyncActionOptions): UseAsyncActionResult<Args, Result>;
