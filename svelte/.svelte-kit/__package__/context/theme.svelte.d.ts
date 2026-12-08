export type ThemeMode = 'light' | 'dark';
export declare class ThemeState {
    theme: ThemeMode;
    constructor(initial?: ThemeMode);
    toggleTheme: () => void;
}
export declare function provideThemeContext(initial?: ThemeMode): ThemeState;
export declare function useTheme(): ThemeState;
