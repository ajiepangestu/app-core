export interface FieldDiffFormatterConfig {
    /** Field key -> display label. */
    labels?: Record<string, string>;
    /** Explicit date field names. Suffixes `_date` and `_at` are matched by default. */
    dateFields?: Iterable<string>;
    /** Explicit currency field names. Suffixes `_amount` and `_price` are matched by default. */
    currencyFields?: Iterable<string>;
    dateSuffixes?: readonly string[];
    currencySuffixes?: readonly string[];
    /** Domain-specific label resolution; runs before the labels map. */
    formatLabel?: (key: string) => string | undefined;
    /** Domain-specific value formatting; runs before the generic formatters. */
    formatValue?: (key: string, value: unknown) => string | undefined;
    /** Domain-specific equality rules; runs after the cleaned-value equality check. */
    valuesEqual?: (key: string, a: unknown, b: unknown) => boolean | undefined;
    formatCurrency?: (value: number) => string;
    formatDate?: (value: string) => string;
    formatBoolean?: (value: boolean) => string;
}
export interface FieldDiffFormatter {
    isDateField: (key: string) => boolean;
    isCurrencyField: (key: string) => boolean;
    formatFieldName: (key: string) => string;
    formatFieldValue: (key: string, value: unknown) => string;
    isFieldValueEqual: (key: string, a: unknown, b: unknown) => boolean;
}
/**
 * Creates reusable field-diff formatting and equality helpers. Domain labels,
 * special cases, and media handling stay in the application.
 */
export declare function createFieldDiffFormatter({ labels, dateFields, currencyFields, dateSuffixes, currencySuffixes, formatLabel, formatValue, valuesEqual, formatCurrency: formatCurrencyValue, formatDate, formatBoolean, }?: FieldDiffFormatterConfig): FieldDiffFormatter;
export interface ParsedFieldDiffEntry {
    before: unknown;
    after: unknown;
    hasBefore: boolean;
}
/**
 * Supports both `{ key: value }` and `{ key: { before, after } }` change maps.
 */
export declare function parseFieldDiffEntry(value: unknown): ParsedFieldDiffEntry;
/** Parses a JSON string change map while returning null for malformed input. */
export declare function parseObjectChanges<T extends Record<string, unknown> = Record<string, unknown>>(changes: unknown): T | null;
