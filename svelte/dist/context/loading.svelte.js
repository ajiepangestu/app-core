import { getContext, setContext } from 'svelte';
const LOADING_CONTEXT_KEY = Symbol('svelte-core:loading');
export class LoadingState {
    isLoading = $state(false);
    message = $state('Memuat...');
    count = 0;
    showLoading = (message = 'Memuat...') => {
        this.count += 1;
        this.message = message;
        this.isLoading = true;
    };
    closeLoading = () => {
        this.count = Math.max(0, this.count - 1);
        if (this.count === 0) {
            this.isLoading = false;
        }
    };
    resetLoading = () => {
        this.count = 0;
        this.isLoading = false;
    };
}
export function provideLoadingContext() {
    return setContext(LOADING_CONTEXT_KEY, new LoadingState());
}
export function useLoading() {
    return getContext(LOADING_CONTEXT_KEY);
}
