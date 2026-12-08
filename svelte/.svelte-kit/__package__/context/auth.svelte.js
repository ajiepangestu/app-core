import { getContext, setContext } from 'svelte';
const AUTH_CONTEXT_KEY = Symbol('svelte-core:auth');
export class AuthState {
    currentUser = $state(null);
    constructor(initialUser = null) {
        this.currentUser = initialUser;
    }
    setCurrentUser = (user) => {
        this.currentUser = user;
    };
    clearSession = () => {
        this.currentUser = null;
    };
}
export function provideAuthContext(initialUser = null) {
    return setContext(AUTH_CONTEXT_KEY, new AuthState(initialUser));
}
export function useAuth() {
    return getContext(AUTH_CONTEXT_KEY);
}
