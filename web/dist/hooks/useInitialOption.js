'use client';
import { useEffect, useRef, useState } from 'react';
/**
 * Keeps a select value in sync with an asynchronously resolved initial option.
 * The resolved option is applied once, so later user selections are not overwritten.
 */
export function useInitialOption(resolvedOption) {
    const [selectedOption, setSelectedOption] = useState(null);
    const initializedRef = useRef(false);
    useEffect(() => {
        if (!resolvedOption || initializedRef.current)
            return;
        initializedRef.current = true;
        setSelectedOption(resolvedOption);
    }, [resolvedOption]);
    return [selectedOption, setSelectedOption];
}
