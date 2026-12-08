/**
 * Delays invoking `fn` until `delayMs` milliseconds have elapsed since the last call.
 */
export function debounce(fn, delayMs) {
    let timerId = null;
    const debounced = (...args) => {
        if (timerId !== null) {
            clearTimeout(timerId);
        }
        timerId = setTimeout(() => {
            timerId = null;
            fn(...args);
        }, delayMs);
    };
    debounced.cancel = () => {
        if (timerId !== null) {
            clearTimeout(timerId);
            timerId = null;
        }
    };
    return debounced;
}
