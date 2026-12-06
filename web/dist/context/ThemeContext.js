'use client';
import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useContext, useEffect, useState } from 'react';
const ThemeContext = createContext(undefined);
export const ThemeProvider = ({ children, storageKey = 'theme', defaultTheme = 'light', }) => {
    const [theme, setTheme] = useState(defaultTheme);
    const [isInitialized, setIsInitialized] = useState(false);
    useEffect(() => {
        const savedTheme = localStorage.getItem(storageKey);
        setTheme(savedTheme || defaultTheme);
        setIsInitialized(true);
    }, [storageKey, defaultTheme]);
    useEffect(() => {
        if (isInitialized && typeof window !== 'undefined') {
            localStorage.setItem(storageKey, theme);
            if (theme === 'dark') {
                document.documentElement.classList.add('dark');
            }
            else {
                document.documentElement.classList.remove('dark');
            }
        }
    }, [theme, isInitialized, storageKey]);
    const toggleTheme = () => {
        setTheme((prevTheme) => (prevTheme === 'light' ? 'dark' : 'light'));
    };
    return _jsx(ThemeContext.Provider, { value: { theme, toggleTheme }, children: children });
};
export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};
