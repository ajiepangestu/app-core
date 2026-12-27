export interface SlidingIndicatorRect {
    top: number;
    left: number;
    width: number;
    height: number;
    visible: boolean;
    animate: boolean;
}
/**
 * Tracks the active `[data-active="true"]` element inside a `relative` container
 * and returns coordinates for a smoothly sliding highlight pill / indicator bar.
 */
export declare function useSlidingIndicator(containerRef: React.RefObject<HTMLElement | null>, deps: readonly unknown[], selector?: string): SlidingIndicatorRect;
