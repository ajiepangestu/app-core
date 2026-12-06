import type React from 'react';
export type Theme = 'light' | 'dark';
export interface ThemeContextType {
    theme: Theme;
    toggleTheme: () => void;
}
export interface ThemeProviderProps {
    children: React.ReactNode;
    storageKey?: string;
    defaultTheme?: Theme;
}
export declare const ThemeProvider: React.FC<ThemeProviderProps>;
export declare const useTheme: () => ThemeContextType;
