export function installFocusRevalidator(options) {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
        return () => { };
    }
    const minInterval = options.minIntervalMs ?? 5000;
    let lastRunAt = 0;
    const trigger = () => {
        if (document.visibilityState !== 'visible')
            return;
        const now = Date.now();
        if (now - lastRunAt < minInterval)
            return;
        lastRunAt = now;
        for (const dep of options.deps) {
            void options.invalidate(dep);
        }
    };
    window.addEventListener('focus', trigger);
    document.addEventListener('visibilitychange', trigger);
    return () => {
        window.removeEventListener('focus', trigger);
        document.removeEventListener('visibilitychange', trigger);
    };
}
