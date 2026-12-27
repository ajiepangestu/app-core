/**
 * Reusable Tailwind CSS class constants using global semantic tokens.
 */
export const SPACING = {
    p: {
        xs: 'p-2',
        sm: 'p-3',
        md: 'p-4',
        lg: 'p-6',
        xl: 'p-8',
    },
    px: {
        xs: 'px-2',
        sm: 'px-3',
        md: 'px-4',
        lg: 'px-6',
        xl: 'px-8',
    },
    py: {
        xs: 'py-1.5',
        sm: 'py-2',
        md: 'py-2.5',
        lg: 'py-3',
        xl: 'py-4',
    },
    m: {
        xs: 'm-2',
        sm: 'm-3',
        md: 'm-4',
        lg: 'm-6',
    },
    mb: {
        xs: 'mb-1',
        sm: 'mb-2',
        md: 'mb-3',
        lg: 'mb-4',
        xl: 'mb-6',
    },
    mt: {
        xs: 'mt-1',
        sm: 'mt-2',
        md: 'mt-3',
        lg: 'mt-4',
    },
    gap: {
        xs: 'gap-1',
        sm: 'gap-1.5',
        md: 'gap-2',
        lg: 'gap-3',
        xl: 'gap-4',
    },
};
export const SIZING = {
    h: {
        input: 'h-11',
        button: 'h-11',
        sm: 'h-8',
        md: 'h-10',
        lg: 'h-12',
    },
    maxW: {
        xs: 'max-w-xs',
        sm: 'max-w-sm',
        md: 'max-w-md',
        lg: 'max-w-lg',
        xl: 'max-w-xl',
        full: 'max-w-full',
    },
    w: {
        full: 'w-full',
    },
};
export const TYPOGRAPHY = {
    title2xl: 'text-title-2xl',
    titleXl: 'text-title-xl',
    titleLg: 'text-title-lg',
    titleMd: 'text-title-md',
    titleSm: 'text-title-sm',
    themeXl: 'text-theme-xl',
    themeSm: 'text-theme-sm',
    themeXs: 'text-theme-xs',
    dense: 'text-theme-dense',
    micro: 'text-theme-2xs',
    nano: 'text-theme-9px',
    pico: 'text-theme-3xs',
};
export const COLORS = {
    text: {
        primary: 'text-gray-900 dark:text-white',
        secondary: 'text-gray-600 dark:text-gray-400',
        muted: 'text-gray-500 dark:text-gray-500',
        error: 'text-error-600 dark:text-error-400',
        success: 'text-success-600 dark:text-success-400',
        warning: 'text-warning-600 dark:text-warning-400',
        info: 'text-brand-600 dark:text-brand-400',
        white: 'text-white',
    },
    bg: {
        primary: 'bg-white dark:bg-gray-900',
        secondary: 'bg-gray-50 dark:bg-gray-800',
        muted: 'bg-gray-100 dark:bg-gray-700',
        input: 'bg-white dark:bg-gray-900',
        error: 'bg-error-50 dark:bg-error-900/20',
        success: 'bg-success-50 dark:bg-success-900/20',
        warning: 'bg-warning-50 dark:bg-warning-900/20',
        info: 'bg-brand-50 dark:bg-brand-900/20',
    },
    border: {
        light: 'border-gray-200 dark:border-gray-700',
        default: 'border-gray-300 dark:border-gray-600',
        error: 'border-error-300 dark:border-error-600',
        success: 'border-success-300 dark:border-success-600',
        info: 'border-brand-300 dark:border-brand-600',
    },
};
export const SHADOWS = {
    xs: 'shadow-theme-xs',
    sm: 'shadow-sm',
    md: 'shadow-md',
    lg: 'shadow-lg',
    xl: 'shadow-xl',
    none: 'shadow-none',
};
export const ROUNDED = {
    none: 'rounded-none',
    sm: 'rounded',
    md: 'rounded-md',
    lg: 'rounded-lg',
    xl: 'rounded-xl',
    '2xl': 'rounded-2xl',
    full: 'rounded-full',
};
export const CONTROL_RADIUS = {
    xs: 'rounded-md',
    sm: 'rounded-lg',
    md: 'rounded-lg',
    lg: 'rounded-xl',
};
export const CONTAINER_RADIUS = {
    inner: 'rounded-lg',
    card: 'rounded-xl',
    modal: 'rounded-xl',
    sheet: 'rounded-t-2xl',
    pill: 'rounded-full',
};
export const TRANSITIONS = {
    fast: 'transition-all duration-150',
    default: 'transition-all duration-200',
    slow: 'transition-all duration-300',
    slower: 'transition-all duration-500',
};
export const INPUT_CLASSES = {
    base: 'h-9 sm:h-11 w-full appearance-none rounded-lg border shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 border-gray-300 bg-white px-3 py-1.5 sm:px-4 sm:py-2.5 text-xs sm:text-sm text-gray-800 focus:ring-3 focus:outline-hidden dark:border-gray-700 dark:bg-gray-900 dark:text-white/90',
    withPlaceholder: 'h-9 sm:h-11 w-full appearance-none rounded-lg border shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 border-gray-300 bg-transparent px-3 py-1.5 sm:px-4 sm:py-2.5 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30',
    textarea: 'w-full appearance-none rounded-lg border shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 border-gray-300 bg-transparent px-3 py-1.5 sm:px-4 sm:py-2.5 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30',
    select: 'h-9 sm:h-11 w-full appearance-none rounded-lg border shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 border-gray-300 bg-white px-3 py-1.5 sm:px-4 sm:py-2.5 text-xs sm:text-sm text-gray-800 focus:ring-3 focus:outline-hidden dark:border-gray-700 dark:bg-gray-900 dark:text-white/90',
};
export const BUTTON_CLASSES = {
    primary: 'inline-flex items-center justify-center gap-1.5 bg-brand-500 font-semibold text-white shadow-theme-xs transition-colors duration-150 hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-1 disabled:cursor-not-allowed disabled:bg-brand-300 disabled:shadow-none dark:focus:ring-offset-gray-900',
    secondary: 'inline-flex items-center gap-1.5 border border-gray-200 bg-white font-medium text-gray-600 shadow-theme-xs transition-colors duration-150 hover:bg-gray-50 hover:border-gray-300 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:border-gray-500',
    danger: 'inline-flex items-center gap-1.5 bg-error-600 font-semibold text-white shadow-theme-xs transition-colors duration-150 hover:bg-error-700 focus:outline-none focus:ring-2 focus:ring-error-500 focus:ring-offset-1',
    icon: 'absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700',
};
export const TABLE_ACTION_CLASSES = {
    edit: 'text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200',
    delete: 'text-error-500 hover:bg-error-50 hover:text-error-700 dark:text-error-400 dark:hover:bg-error-900/20 dark:hover:text-error-300',
};
export const MODAL_CLASSES = {
    container: 'flex max-h-[calc(100vh-2rem)] w-full max-w-2xl scale-100 transform flex-col overflow-hidden rounded-xl border border-gray-200 bg-white opacity-100 shadow-xl transition-all duration-200 ease-out dark:border-gray-700 dark:bg-gray-900',
    overlay: 'fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 backdrop-blur-sm transition-all duration-200 ease-out p-4 overflow-hidden',
    header: 'flex items-center justify-between border-b border-gray-200 bg-white px-6 py-4 dark:border-gray-700 dark:bg-gray-900 shrink-0',
};
export const TABLE_CLASSES = {
    cell: 'h-full w-fit border-b border-gray-100 px-2 py-1.5 sm:px-3.5 sm:py-2.5 dark:border-white/[0.05]',
    headerCell: 'h-full w-fit border-b border-gray-200 bg-gray-50 px-2 py-1.5 sm:px-3.5 sm:py-2.5 text-[10px] sm:text-xs font-semibold text-gray-700 dark:border-white/[0.05] dark:bg-gray-800/60 dark:text-gray-300',
    numericCell: 'h-full w-fit border-b border-gray-100 px-2 py-1.5 sm:px-3.5 sm:py-2.5 font-medium tabular-nums dark:border-white/[0.05]',
};
export const CARD_CLASSES = {
    container: 'rounded-xl bg-white p-6 dark:bg-gray-800 border border-gray-200 dark:border-gray-700',
    hoverable: 'rounded-xl bg-white p-6 hover:shadow-theme-md dark:bg-gray-800 border border-gray-200 dark:border-gray-700 transition-all duration-200',
    gradient: 'rounded-xl bg-gradient-to-br from-white to-gray-50 p-6 dark:from-gray-800 dark:to-gray-900 border border-gray-200 dark:border-gray-700',
    minimal: 'rounded-xl bg-white p-4 dark:bg-gray-800',
};
export const BADGE_CLASSES = {
    default: 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
    success: 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-success-50 text-success-700 dark:bg-success-900/30 dark:text-success-300',
    error: 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-error-50 text-error-700 dark:bg-error-900/30 dark:text-error-300',
    warning: 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-warning-50 text-warning-700 dark:bg-warning-900/30 dark:text-warning-300',
    info: 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300',
};
export const FORM_SECTION_CLASSES = {
    container: 'rounded-xl bg-white p-6 dark:bg-gray-800 border border-gray-200 dark:border-gray-700',
    header: 'mb-4 border-b border-gray-200 pb-3 dark:border-gray-700',
    title: 'text-lg font-semibold text-gray-900 dark:text-white',
    description: 'mt-1 text-sm text-gray-500 dark:text-gray-400',
    content: 'space-y-4',
};
export const SECTION_CLASSES = {
    alert: {
        container: 'rounded-lg border p-4',
        info: 'border-brand-200 bg-brand-50 dark:border-brand-800 dark:bg-brand-900/20',
        success: 'border-success-200 bg-success-50 dark:border-success-800 dark:bg-success-900/20',
        warning: 'border-warning-200 bg-warning-50 dark:border-warning-800 dark:bg-warning-900/20',
        error: 'border-error-200 bg-error-50 dark:border-error-800 dark:bg-error-900/20',
    },
};
export const FOCUS_RING = {
    default: 'focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 dark:focus:ring-brand-400 dark:focus:ring-offset-gray-900',
    sm: 'focus:outline-none focus:ring-1 focus:ring-brand-500 dark:focus:ring-brand-400',
    blue: 'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-200',
};
export const DEBOUNCE_DELAY = 750;
