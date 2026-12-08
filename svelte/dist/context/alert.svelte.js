import { getContext, setContext } from 'svelte';
const ALERT_CONTEXT_KEY = Symbol('svelte-core:alert');
export class AlertState {
    alerts = $state([]);
    timers = new Map();
    showAlert = (input) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const item = { id, ...input };
        this.alerts = [...this.alerts, item];
        const duration = input.duration ?? 5000;
        if (duration > 0) {
            const timer = setTimeout(() => this.closeAlert(id), duration);
            this.timers.set(id, timer);
        }
        return id;
    };
    closeAlert = (id) => {
        if (!id) {
            for (const timer of this.timers.values())
                clearTimeout(timer);
            this.timers.clear();
            this.alerts = [];
            return;
        }
        const timer = this.timers.get(id);
        if (timer) {
            clearTimeout(timer);
            this.timers.delete(id);
        }
        this.alerts = this.alerts.filter((a) => a.id !== id);
    };
}
export function provideAlertContext() {
    return setContext(ALERT_CONTEXT_KEY, new AlertState());
}
export function useAlert() {
    return getContext(ALERT_CONTEXT_KEY);
}
