'use client';
import { useLayoutEffect, useRef, useState } from 'react';
const INITIAL_RECT = {
    top: 0,
    left: 0,
    width: 0,
    height: 0,
    visible: false,
    animate: false,
};
/**
 * Tracks the active `[data-active="true"]` element inside a `relative` container
 * and returns coordinates for a smoothly sliding highlight pill / indicator bar.
 */
export function useSlidingIndicator(containerRef, deps, selector = '[data-active="true"]') {
    const [rect, setRect] = useState(INITIAL_RECT);
    const hasPositionedRef = useRef(false);
    useLayoutEffect(() => {
        const container = containerRef.current;
        if (!container)
            return;
        const activeEl = container.querySelector(selector);
        if (!activeEl) {
            hasPositionedRef.current = false;
            setRect((prev) => (prev.visible ? { ...prev, visible: false } : prev));
            return;
        }
        const containerRect = container.getBoundingClientRect();
        const activeRect = activeEl.getBoundingClientRect();
        const top = activeRect.top - containerRect.top + container.scrollTop;
        const left = activeRect.left - containerRect.left + container.scrollLeft;
        const width = activeRect.width;
        const height = activeRect.height;
        const shouldAnimate = hasPositionedRef.current;
        hasPositionedRef.current = true;
        setRect({
            top,
            left,
            width,
            height,
            visible: true,
            animate: shouldAnimate,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);
    return rect;
}
