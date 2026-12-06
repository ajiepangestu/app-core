/**
 * Parse YYYY-MM-DD string to Date object in local timezone
 * This prevents timezone offset issues when parsing date strings
 *
 * @param dateString - Date string in YYYY-MM-DD format
 * @returns Date object in local timezone
 *
 * @example
 * parseDateStringLocal('2025-10-13') // Returns Date object for Oct 13, 2025 at 00:00:00 local time
 */
export declare const parseDateStringLocal: (dateString: string) => Date;
/**
 * Format Date object to YYYY-MM-DD string in local timezone
 * This prevents timezone offset issues when converting dates
 *
 * @param date - Date object or date string
 * @returns YYYY-MM-DD formatted string
 *
 * @example
 * formatDateToLocal(new Date('2025-10-13')) // Returns '2025-10-13' (not '2025-10-12')
 */
export declare const formatDateToLocal: (date: Date | string) => string;
/**
 * Converts a user-entered dd/mm/yyyy, ISO date string, or Date object to the API's YYYY-MM-DD format.
 * Returns empty string '' if input is empty, invalid, or partial.
 */
export declare const parseDateInput: (value?: string | Date | null) => string;
/** Formats an ISO YYYY-MM-DD string, Date object, or timestamp to dd/mm/yyyy (or dd/mm/yy when shortYear is true). */
export declare const formatDateNumeric: (value?: string | Date | null, shortYear?: boolean) => string;
export declare const DateLongHand: string[];
export declare const DateShortHand: string[];
/**
 * Format date string to Indonesian locale with long month name
 * @param dateString - Date string to format
 * @returns Formatted date string (e.g., "13 Oktober 2025") or "-" if empty
 *
 * @example
 * formatDateLong('2025-10-13') // Returns '13 Oktober 2025'
 */
export declare const formatDateLong: (dateString?: string | null) => string;
export interface DateShortParts {
    day: string;
    month: string;
    year: string;
}
/**
 * Parses a date string into day, 3-letter Indonesian month, and 4-digit year parts.
 * Returns null if empty or invalid.
 */
export declare const parseDateShortParts: (dateString?: string | null) => DateShortParts | null;
/**
 * Format date string to Indonesian locale with short month (e.g. "13 Okt 2025")
 * Returns "-" if empty or invalid.
 */
export declare const formatDateShort: (dateString?: string | null) => string;
/**
 * Format date string with time (e.g. "13 Okt 2025, 14:30")
 */
export declare const formatDateTime: (dateString?: string | null) => string;
/**
 * Format time portion in Indonesian locale (e.g. "14:30" or "14:30:05" when includeSeconds is true).
 * Returns '' if empty or invalid.
 */
export declare const formatTimeShort: (value?: string | Date | null, includeSeconds?: boolean) => string;
/**
 * Safely extracts a YYYY-MM-DD string suitable for HTML <input type="date">
 * from an ISO string, Date object, or timestamp without timezone shift.
 *
 * @param value - Date string, Date object, or null/undefined
 * @param fallbackToToday - If true and value is empty/null, returns today's local YYYY-MM-DD
 * @returns YYYY-MM-DD string or empty string ''
 *
 * @example
 * toDateInputValue('2025-10-13T14:30:00Z') // '2025-10-13'
 * toDateInputValue(new Date()) // '2026-09-26'
 * toDateInputValue(null, true) // '2026-09-26'
 * toDateInputValue(null, false) // ''
 */
export declare const toDateInputValue: (value?: string | Date | null, fallbackToToday?: boolean) => string;
