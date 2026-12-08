import { getContext, setContext } from 'svelte';
const THEME_CONTEXT_KEY = Symbol('svelte-core:theme');
export class ThemeState {
    theme = $state('light');
    constructor(initial = 'light') {
        this.theme = initial;
    }
    toggleTheme = () => {
        this.theme = this.theme === 'light' ? 'dark' : 'light';
        if (typeof document !== 'undefined') {
            document.documentElement.classList.toggle('dark', this.theme === 'dark');
        }
    };
}
export function provideThemeContext(initial = 'light') {
    return setContext(THEME_CONTEXT_KEY, new ThemeState(initial));
}
export function useTheme() {
    return getContext(THEME_CONTEXT_KEY);
}
