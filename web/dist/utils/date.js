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
export const parseDateStringLocal = (dateString) => {
    const [year, month, day] = dateString.split('-').map(Number);
    return new Date(year, month - 1, day);
};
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
export const formatDateToLocal = (date) => {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};
/**
 * Converts a user-entered dd/mm/yyyy, ISO date string, or Date object to the API's YYYY-MM-DD format.
 * Returns empty string '' if input is empty, invalid, or partial.
 */
export const parseDateInput = (value) => {
    if (!value)
        return '';
    if (value instanceof Date) {
        return isNaN(value.getTime()) ? '' : formatDateToLocal(value);
    }
    const trimmed = String(value).trim();
    if (!trimmed)
        return '';
    // Format: dd/mm/yyyy
    const dmyMatch = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (dmyMatch) {
        return `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`;
    }
    // Format: YYYY-MM-DD or starts with YYYY-MM-DD (e.g. ISO timestamp YYYY-MM-DDTHH:mm:ss...)
    const isoMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
    if (isoMatch) {
        return isoMatch[1];
    }
    // Try Date parsing as fallback
    const d = new Date(trimmed);
    if (!isNaN(d.getTime())) {
        return formatDateToLocal(d);
    }
    return '';
};
/** Formats an ISO YYYY-MM-DD string, Date object, or timestamp to dd/mm/yyyy (or dd/mm/yy when shortYear is true). */
export const formatDateNumeric = (value, shortYear = false) => {
    if (!value)
        return '';
    if (value instanceof Date) {
        if (isNaN(value.getTime()))
            return '';
        const year = shortYear ? String(value.getFullYear()).slice(-2) : String(value.getFullYear());
        return `${String(value.getDate()).padStart(2, '0')}/${String(value.getMonth() + 1).padStart(2, '0')}/${year}`;
    }
    const iso = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) {
        const year = shortYear ? iso[1].slice(-2) : iso[1];
        return `${iso[3]}/${iso[2]}/${year}`;
    }
    return String(value);
};
export const DateLongHand = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
];
export const DateShortHand = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
/**
 * Format date string to Indonesian locale with long month name
 * @param dateString - Date string to format
 * @returns Formatted date string (e.g., "13 Oktober 2025") or "-" if empty
 *
 * @example
 * formatDateLong('2025-10-13') // Returns '13 Oktober 2025'
 */
export const formatDateLong = (dateString) => {
    if (!dateString)
        return '-';
    const isoMatch = String(dateString).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
        const [, y, m, d] = isoMatch;
        const monthIdx = parseInt(m, 10) - 1;
        const monthName = DateLongHand[monthIdx] || m;
        return `${parseInt(d, 10)} ${monthName} ${y}`;
    }
    const dateObj = new Date(dateString);
    if (isNaN(dateObj.getTime()))
        return '-';
    return dateObj.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
};
/**
 * Parses a date string into day, 3-letter Indonesian month, and 4-digit year parts.
 * Returns null if empty or invalid.
 */
export const parseDateShortParts = (dateString) => {
    if (!dateString)
        return null;
    const isoMatch = String(dateString).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
        const [, y, m, d] = isoMatch;
        const monthIdx = parseInt(m, 10) - 1;
        const monthName = DateShortHand[monthIdx] || m;
        return {
            day: String(parseInt(d, 10)),
            month: monthName,
            year: y,
        };
    }
    const parsed = new Date(dateString);
    if (isNaN(parsed.getTime()))
        return null;
    return {
        day: String(parsed.getDate()),
        month: DateShortHand[parsed.getMonth()] || String(parsed.getMonth() + 1),
        year: String(parsed.getFullYear()),
    };
};
/**
 * Format date string to Indonesian locale with short month (e.g. "13 Okt 2025")
 * Returns "-" if empty or invalid.
 */
export const formatDateShort = (dateString) => {
    const parts = parseDateShortParts(dateString);
    if (!parts)
        return '-';
    return `${parts.day} ${parts.month} ${parts.year}`;
};
/**
 * Format date string with time (e.g. "13 Okt 2025, 14:30")
 */
export const formatDateTime = (dateString) => {
    if (!dateString)
        return '-';
    const d = new Date(dateString);
    if (isNaN(d.getTime()))
        return '-';
    return d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};
/**
 * Format time portion in Indonesian locale (e.g. "14:30" or "14:30:05" when includeSeconds is true).
 * Returns '' if empty or invalid.
 */
export const formatTimeShort = (value, includeSeconds = false) => {
    if (!value)
        return '';
    const d = value instanceof Date ? value : new Date(value);
    if (isNaN(d.getTime()))
        return '';
    return d.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        ...(includeSeconds ? { second: '2-digit' } : {}),
    });
};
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
export const toDateInputValue = (value, fallbackToToday = false) => {
    if (!value) {
        return fallbackToToday ? formatDateToLocal(new Date()) : '';
    }
    if (value instanceof Date) {
        if (isNaN(value.getTime())) {
            return fallbackToToday ? formatDateToLocal(new Date()) : '';
        }
        return formatDateToLocal(value);
    }
    const str = String(value).trim();
    if (!str) {
        return fallbackToToday ? formatDateToLocal(new Date()) : '';
    }
    // Support dd/mm/yyyy
    const dmyMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (dmyMatch) {
        return `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`;
    }
    // Fast-path match for YYYY-MM-DD at the start of string (e.g. ISO 8601 strings)
    const match = str.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) {
        return match[1];
    }
    // Fallback to parsing with Date if string has another valid format
    const parsed = new Date(str);
    if (!isNaN(parsed.getTime())) {
        return formatDateToLocal(parsed);
    }
    return fallbackToToday ? formatDateToLocal(new Date()) : '';
};
