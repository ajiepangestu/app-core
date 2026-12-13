'use client';
import { useCallback, useRef, useState } from 'react';
/**
 * Wraps an async action with a stable pending flag and prevents concurrent runs.
 * UI-specific error reporting stays in the caller through `onError`.
 */
export function useAsyncAction(action, options = {}) {
    const [isPending, setIsPending] = useState(false);
    const pendingRef = useRef(false);
    const actionRef = useRef(action);
    const optionsRef = useRef(options);
    actionRef.current = action;
    optionsRef.current = options;
    const run = useCallback(async (...args) => {
        if (pendingRef.current)
            return undefined;
        pendingRef.current = true;
        setIsPending(true);
        try {
            return await actionRef.current(...args);
        }
        catch (error) {
            const { onError, rethrow } = optionsRef.current;
            onError?.(error);
            if (rethrow ?? !onError)
                throw error;
            return undefined;
        }
        finally {
            pendingRef.current = false;
            setIsPending(false);
        }
    }, []);
    return { isPending, run };
}
