import { formatCurrency } from './currency.js';
import { formatDateShort, toDateInputValue } from './date.js';
const DEFAULT_DATE_SUFFIXES = ['_date', '_at'];
const DEFAULT_CURRENCY_SUFFIXES = ['_amount', '_price', 'Amount', 'Price'];
function cleanValue(value) {
    return value === '-' || value === null || value === undefined ? '' : value;
}
/**
 * Creates reusable field-diff formatting and equality helpers. Domain labels,
 * special cases, and media handling stay in the application.
 */
export function createFieldDiffFormatter({ labels = {}, dateFields, currencyFields, dateSuffixes = DEFAULT_DATE_SUFFIXES, currencySuffixes = DEFAULT_CURRENCY_SUFFIXES, formatLabel, formatValue, valuesEqual, formatCurrency: formatCurrencyValue = (value) => formatCurrency(value), formatDate = (value) => formatDateShort(value), formatBoolean = (value) => (value ? 'Ya' : 'Tidak'), } = {}) {
    const dateFieldSet = new Set(dateFields ?? []);
    const currencyFieldSet = new Set(currencyFields ?? []);
    const isDateField = (key) => dateFieldSet.has(key) || dateSuffixes.some((suffix) => key.endsWith(suffix));
    const isCurrencyField = (key) => currencyFieldSet.has(key) || currencySuffixes.some((suffix) => key.endsWith(suffix));
    const formatFieldName = (key) => formatLabel?.(key) || labels[key] || key;
    const formatFieldValue = (key, value) => {
        if (value === null || value === undefined || value === '' || value === '-')
            return '-';
        const domainValue = formatValue?.(key, value);
        if (domainValue !== undefined)
            return domainValue;
        if (typeof value === 'boolean')
            return formatBoolean(value);
        if (isCurrencyField(key)) {
            const num = Number(value);
            if (!isNaN(num))
                return formatCurrencyValue(num);
        }
        if (isDateField(key)) {
            const dateInput = toDateInputValue(typeof value === 'string' || value instanceof Date ? value : null);
            if (dateInput)
                return formatDate(dateInput);
        }
        if (typeof value === 'object') {
            return JSON.stringify(value);
        }
        return String(value);
    };
    const isFieldValueEqual = (key, a, b) => {
        const cleanA = cleanValue(a);
        const cleanB = cleanValue(b);
        if (cleanA === cleanB)
            return true;
        const domainEqual = valuesEqual?.(key, cleanA, cleanB);
        if (domainEqual !== undefined)
            return domainEqual;
        if (isDateField(key)) {
            const dateA = toDateInputValue(typeof cleanA === 'string' || cleanA instanceof Date ? cleanA : null);
            const dateB = toDateInputValue(typeof cleanB === 'string' || cleanB instanceof Date ? cleanB : null);
            if (dateA && dateB)
                return dateA === dateB;
        }
        if (typeof cleanA === 'boolean' || typeof cleanB === 'boolean') {
            return Boolean(cleanA) === Boolean(cleanB);
        }
        if (typeof cleanA === 'number' || typeof cleanB === 'number' || isCurrencyField(key)) {
            const numA = Number(cleanA);
            const numB = Number(cleanB);
            if (!isNaN(numA) && !isNaN(numB))
                return numA === numB;
        }
        return String(cleanA).trim() === String(cleanB).trim();
    };
    return {
        isDateField,
        isCurrencyField,
        formatFieldName,
        formatFieldValue,
        isFieldValueEqual,
    };
}
/**
 * Supports both `{ key: value }` and `{ key: { before, after } }` change maps.
 */
export function parseFieldDiffEntry(value) {
    if (value && typeof value === 'object' && !Array.isArray(value) && ('before' in value || 'after' in value)) {
        const diff = value;
        return {
            before: diff.before !== undefined ? diff.before : '-',
            after: diff.after !== undefined ? diff.after : '-',
            hasBefore: diff.before !== undefined,
        };
    }
    return { before: '-', after: value, hasBefore: false };
}
/** Parses a JSON string change map while returning null for malformed input. */
export function parseObjectChanges(changes) {
    if (!changes)
        return null;
    if (typeof changes === 'string') {
        try {
            const parsed = JSON.parse(changes);
            return parsed && typeof parsed === 'object' ? parsed : null;
        }
        catch {
            return null;
        }
    }
    return typeof changes === 'object' ? changes : null;
}
