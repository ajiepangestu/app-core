/**
 * Reusable Tailwind CSS class constants using global semantic tokens.
 */
export declare const SPACING: {
    readonly p: {
        readonly xs: "p-2";
        readonly sm: "p-3";
        readonly md: "p-4";
        readonly lg: "p-6";
        readonly xl: "p-8";
    };
    readonly px: {
        readonly xs: "px-2";
        readonly sm: "px-3";
        readonly md: "px-4";
        readonly lg: "px-6";
        readonly xl: "px-8";
    };
    readonly py: {
        readonly xs: "py-1.5";
        readonly sm: "py-2";
        readonly md: "py-2.5";
        readonly lg: "py-3";
        readonly xl: "py-4";
    };
    readonly m: {
        readonly xs: "m-2";
        readonly sm: "m-3";
        readonly md: "m-4";
        readonly lg: "m-6";
    };
    readonly mb: {
        readonly xs: "mb-1";
        readonly sm: "mb-2";
        readonly md: "mb-3";
        readonly lg: "mb-4";
        readonly xl: "mb-6";
    };
    readonly mt: {
        readonly xs: "mt-1";
        readonly sm: "mt-2";
        readonly md: "mt-3";
        readonly lg: "mt-4";
    };
    readonly gap: {
        readonly xs: "gap-1";
        readonly sm: "gap-1.5";
        readonly md: "gap-2";
        readonly lg: "gap-3";
        readonly xl: "gap-4";
    };
};
export declare const SIZING: {
    readonly h: {
        readonly input: "h-11";
        readonly button: "h-11";
        readonly sm: "h-8";
        readonly md: "h-10";
        readonly lg: "h-12";
    };
    readonly maxW: {
        readonly xs: "max-w-xs";
        readonly sm: "max-w-sm";
        readonly md: "max-w-md";
        readonly lg: "max-w-lg";
        readonly xl: "max-w-xl";
        readonly full: "max-w-full";
    };
    readonly w: {
        readonly full: "w-full";
    };
};
export declare const TYPOGRAPHY: {
    readonly title2xl: "text-title-2xl";
    readonly titleXl: "text-title-xl";
    readonly titleLg: "text-title-lg";
    readonly titleMd: "text-title-md";
    readonly titleSm: "text-title-sm";
    readonly themeXl: "text-theme-xl";
    readonly themeSm: "text-theme-sm";
    readonly themeXs: "text-theme-xs";
    readonly dense: "text-theme-dense";
    readonly micro: "text-theme-2xs";
    readonly nano: "text-theme-9px";
    readonly pico: "text-theme-3xs";
};
export declare const COLORS: {
    readonly text: {
        readonly primary: "text-gray-900 dark:text-white";
        readonly secondary: "text-gray-600 dark:text-gray-400";
        readonly muted: "text-gray-500 dark:text-gray-500";
        readonly error: "text-error-600 dark:text-error-400";
        readonly success: "text-success-600 dark:text-success-400";
        readonly warning: "text-warning-600 dark:text-warning-400";
        readonly info: "text-brand-600 dark:text-brand-400";
        readonly white: "text-white";
    };
    readonly bg: {
        readonly primary: "bg-white dark:bg-gray-900";
        readonly secondary: "bg-gray-50 dark:bg-gray-800";
        readonly muted: "bg-gray-100 dark:bg-gray-700";
        readonly input: "bg-white dark:bg-gray-900";
        readonly error: "bg-error-50 dark:bg-error-900/20";
        readonly success: "bg-success-50 dark:bg-success-900/20";
        readonly warning: "bg-warning-50 dark:bg-warning-900/20";
        readonly info: "bg-brand-50 dark:bg-brand-900/20";
    };
    readonly border: {
        readonly light: "border-gray-200 dark:border-gray-700";
        readonly default: "border-gray-300 dark:border-gray-600";
        readonly error: "border-error-300 dark:border-error-600";
        readonly success: "border-success-300 dark:border-success-600";
        readonly info: "border-brand-300 dark:border-brand-600";
    };
};
export declare const SHADOWS: {
    readonly xs: "shadow-theme-xs";
    readonly sm: "shadow-sm";
    readonly md: "shadow-md";
    readonly lg: "shadow-lg";
    readonly xl: "shadow-xl";
    readonly none: "shadow-none";
};
export declare const ROUNDED: {
    readonly none: "rounded-none";
    readonly sm: "rounded";
    readonly md: "rounded-md";
    readonly lg: "rounded-lg";
    readonly xl: "rounded-xl";
    readonly '2xl': "rounded-2xl";
    readonly full: "rounded-full";
};
export declare const CONTROL_RADIUS: {
    readonly xs: "rounded-md";
    readonly sm: "rounded-lg";
    readonly md: "rounded-lg";
    readonly lg: "rounded-xl";
};
export declare const CONTAINER_RADIUS: {
    readonly inner: "rounded-lg";
    readonly card: "rounded-xl";
    readonly modal: "rounded-xl";
    readonly sheet: "rounded-t-2xl";
    readonly pill: "rounded-full";
};
export declare const TRANSITIONS: {
    readonly fast: "transition-all duration-150";
    readonly default: "transition-all duration-200";
    readonly slow: "transition-all duration-300";
    readonly slower: "transition-all duration-500";
};
export declare const INPUT_CLASSES: {
    readonly base: "h-9 sm:h-11 w-full appearance-none rounded-lg border shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 border-gray-300 bg-white px-3 py-1.5 sm:px-4 sm:py-2.5 text-xs sm:text-sm text-gray-800 focus:ring-3 focus:outline-hidden dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";
    readonly withPlaceholder: "h-9 sm:h-11 w-full appearance-none rounded-lg border shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 border-gray-300 bg-transparent px-3 py-1.5 sm:px-4 sm:py-2.5 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30";
    readonly textarea: "w-full appearance-none rounded-lg border shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 border-gray-300 bg-transparent px-3 py-1.5 sm:px-4 sm:py-2.5 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30";
    readonly select: "h-9 sm:h-11 w-full appearance-none rounded-lg border shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 border-gray-300 bg-white px-3 py-1.5 sm:px-4 sm:py-2.5 text-xs sm:text-sm text-gray-800 focus:ring-3 focus:outline-hidden dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";
};
export declare const BUTTON_CLASSES: {
    readonly primary: "inline-flex items-center justify-center gap-1.5 bg-brand-500 font-semibold text-white shadow-theme-xs transition-colors duration-150 hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-1 disabled:cursor-not-allowed disabled:bg-brand-300 disabled:shadow-none dark:focus:ring-offset-gray-900";
    readonly secondary: "inline-flex items-center gap-1.5 border border-gray-200 bg-white font-medium text-gray-600 shadow-theme-xs transition-colors duration-150 hover:bg-gray-50 hover:border-gray-300 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:border-gray-500";
    readonly danger: "inline-flex items-center gap-1.5 bg-error-600 font-semibold text-white shadow-theme-xs transition-colors duration-150 hover:bg-error-700 focus:outline-none focus:ring-2 focus:ring-error-500 focus:ring-offset-1";
    readonly icon: "absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700";
};
export declare const TABLE_ACTION_CLASSES: {
    readonly edit: "text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200";
    readonly delete: "text-error-500 hover:bg-error-50 hover:text-error-700 dark:text-error-400 dark:hover:bg-error-900/20 dark:hover:text-error-300";
};
export declare const MODAL_CLASSES: {
    readonly container: "flex max-h-[calc(100vh-2rem)] w-full max-w-2xl scale-100 transform flex-col overflow-hidden rounded-xl border border-gray-200 bg-white opacity-100 shadow-xl transition-all duration-200 ease-out dark:border-gray-700 dark:bg-gray-900";
    readonly overlay: "fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 backdrop-blur-sm transition-all duration-200 ease-out p-4 overflow-hidden";
    readonly header: "flex items-center justify-between border-b border-gray-200 bg-white px-6 py-4 dark:border-gray-700 dark:bg-gray-900 shrink-0";
};
export declare const TABLE_CLASSES: {
    readonly cell: "h-full w-fit border-b border-gray-100 px-2 py-1.5 sm:px-3.5 sm:py-2.5 dark:border-white/[0.05]";
    readonly headerCell: "h-full w-fit border-b border-gray-200 bg-gray-50 px-2 py-1.5 sm:px-3.5 sm:py-2.5 text-[10px] sm:text-xs font-semibold text-gray-700 dark:border-white/[0.05] dark:bg-gray-800/60 dark:text-gray-300";
    readonly numericCell: "h-full w-fit border-b border-gray-100 px-2 py-1.5 sm:px-3.5 sm:py-2.5 font-medium tabular-nums dark:border-white/[0.05]";
};
export declare const CARD_CLASSES: {
    readonly container: "rounded-xl bg-white p-6 dark:bg-gray-800 border border-gray-200 dark:border-gray-700";
    readonly hoverable: "rounded-xl bg-white p-6 hover:shadow-theme-md dark:bg-gray-800 border border-gray-200 dark:border-gray-700 transition-all duration-200";
    readonly gradient: "rounded-xl bg-gradient-to-br from-white to-gray-50 p-6 dark:from-gray-800 dark:to-gray-900 border border-gray-200 dark:border-gray-700";
    readonly minimal: "rounded-xl bg-white p-4 dark:bg-gray-800";
};
export declare const BADGE_CLASSES: {
    readonly default: "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium";
    readonly success: "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-success-50 text-success-700 dark:bg-success-900/30 dark:text-success-300";
    readonly error: "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-error-50 text-error-700 dark:bg-error-900/30 dark:text-error-300";
    readonly warning: "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-warning-50 text-warning-700 dark:bg-warning-900/30 dark:text-warning-300";
    readonly info: "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300";
};
export declare const FORM_SECTION_CLASSES: {
    readonly container: "rounded-xl bg-white p-6 dark:bg-gray-800 border border-gray-200 dark:border-gray-700";
    readonly header: "mb-4 border-b border-gray-200 pb-3 dark:border-gray-700";
    readonly title: "text-lg font-semibold text-gray-900 dark:text-white";
    readonly description: "mt-1 text-sm text-gray-500 dark:text-gray-400";
    readonly content: "space-y-4";
};
export declare const SECTION_CLASSES: {
    readonly alert: {
        readonly container: "rounded-lg border p-4";
        readonly info: "border-brand-200 bg-brand-50 dark:border-brand-800 dark:bg-brand-900/20";
        readonly success: "border-success-200 bg-success-50 dark:border-success-800 dark:bg-success-900/20";
        readonly warning: "border-warning-200 bg-warning-50 dark:border-warning-800 dark:bg-warning-900/20";
        readonly error: "border-error-200 bg-error-50 dark:border-error-800 dark:bg-error-900/20";
    };
};
export declare const FOCUS_RING: {
    readonly default: "focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 dark:focus:ring-brand-400 dark:focus:ring-offset-gray-900";
    readonly sm: "focus:outline-none focus:ring-1 focus:ring-brand-500 dark:focus:ring-brand-400";
    readonly blue: "focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-200";
};
export declare const DEBOUNCE_DELAY = 750;
