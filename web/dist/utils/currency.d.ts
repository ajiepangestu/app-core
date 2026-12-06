export declare function formatCurrency(amount: number | null | undefined, currency?: string, locale?: string): string;
export declare function parseCurrency(value: any): string;
export declare function parseCurrencyString(value: any): number;
export declare function formatDisplayCurrency(value: number | string | null | undefined): string;
export declare function formatMillions(value: number | null | undefined, options?: {
    truncateDecimals?: boolean;
}): string;
/**
 * Format currency input without leading zeros
 * Used for form inputs to prevent leading zeros while typing
 * @param value - The value to format
 * @returns Formatted string with thousands separator (e.g., "1.000.000")
 *
 * @example
 * formatCurrencyInput('0001234') // Returns '1.234'
 * formatCurrencyInput('1234567') // Returns '1.234.567'
 */
export declare function formatCurrencyInput(value: any): string;
/**
 * Format general numbers/quantities with thousand separators.
 * @example formatNumber(1500) -> "1.500"
 */
export declare function formatNumber(value: number | null | undefined, locale?: string): string;
/**
 * Unmasks formatted number strings into clean primitive numbers for API payloads.
 * Strips thousand separator dots and converts comma decimals to dots.
 * @example parseNumberString("1.500,5") -> 1500.5
 */
export declare function parseNumberString(value: any): number;
