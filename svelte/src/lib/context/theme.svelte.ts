import { getContext, setContext } from 'svelte'

const THEME_CONTEXT_KEY = Symbol('svelte-core:theme')

export type ThemeMode = 'light' | 'dark'

export class ThemeState {
  theme = $state<ThemeMode>('light')

  constructor(initial: ThemeMode = 'light') {
    this.theme = initial
  }

  toggleTheme = (): void => {
    this.theme = this.theme === 'light' ? 'dark' : 'light'
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', this.theme === 'dark')
    }
  }
}

export function provideThemeContext(initial: ThemeMode = 'light'): ThemeState {
  return setContext(THEME_CONTEXT_KEY, new ThemeState(initial))
}

export function useTheme(): ThemeState {
  return getContext<ThemeState>(THEME_CONTEXT_KEY)
}
