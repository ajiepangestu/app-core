import { formatCurrency } from './currency.js'
import { formatDateShort, toDateInputValue } from './date.js'

export interface FieldDiffFormatterConfig {
  /** Field key -> display label. */
  labels?: Record<string, string>
  /** Explicit date field names. Suffixes `_date` and `_at` are matched by default. */
  dateFields?: Iterable<string>
  /** Explicit currency field names. Suffixes `_amount` and `_price` are matched by default. */
  currencyFields?: Iterable<string>
  dateSuffixes?: readonly string[]
  currencySuffixes?: readonly string[]
  /** Domain-specific label resolution; runs before the labels map. */
  formatLabel?: (key: string) => string | undefined
  /** Domain-specific value formatting; runs before the generic formatters. */
  formatValue?: (key: string, value: unknown) => string | undefined
  /** Domain-specific equality rules; runs after the cleaned-value equality check. */
  valuesEqual?: (key: string, a: unknown, b: unknown) => boolean | undefined
  formatCurrency?: (value: number) => string
  formatDate?: (value: string | Date) => string
  formatBoolean?: (value: boolean) => string
}

export interface FieldDiffFormatter {
  isDateField: (key: string) => boolean
  isCurrencyField: (key: string) => boolean
  formatFieldName: (key: string) => string
  formatFieldValue: (key: string, value: unknown) => string
  isFieldValueEqual: (key: string, a: unknown, b: unknown) => boolean
}

const DEFAULT_DATE_SUFFIXES = ['_date', '_at'] as const
const DEFAULT_CURRENCY_SUFFIXES = ['_amount', '_price', 'Amount', 'Price'] as const

function cleanValue(value: unknown): unknown {
  return value === '-' || value === null || value === undefined ? '' : value
}

/**
 * Creates reusable field-diff formatting and equality helpers. Domain labels,
 * special cases, and media handling stay in the application.
 */
export function createFieldDiffFormatter({
  labels = {},
  dateFields,
  currencyFields,
  dateSuffixes = DEFAULT_DATE_SUFFIXES,
  currencySuffixes = DEFAULT_CURRENCY_SUFFIXES,
  formatLabel,
  formatValue,
  valuesEqual,
  formatCurrency: formatCurrencyValue = (value) => formatCurrency(value),
  formatDate = (value) => formatDateShort(value),
  formatBoolean = (value) => (value ? 'Ya' : 'Tidak'),
}: FieldDiffFormatterConfig = {}): FieldDiffFormatter {
  const dateFieldSet = new Set(dateFields ?? [])
  const currencyFieldSet = new Set(currencyFields ?? [])

  const isDateField = (key: string) =>
    dateFieldSet.has(key) || dateSuffixes.some((suffix) => key.endsWith(suffix))

  const isCurrencyField = (key: string) =>
    currencyFieldSet.has(key) || currencySuffixes.some((suffix) => key.endsWith(suffix))

  const formatFieldName = (key: string) => formatLabel?.(key) || labels[key] || key

  const formatFieldValue = (key: string, value: unknown): string => {
    if (value === null || value === undefined || value === '' || value === '-') return '-'

    const domainValue = formatValue?.(key, value)
    if (domainValue !== undefined) return domainValue

    if (typeof value === 'boolean') return formatBoolean(value)

    if (isCurrencyField(key)) {
      const num = Number(value)
      if (!isNaN(num)) return formatCurrencyValue(num)
    }

    if (isDateField(key)) {
      const dateInput = toDateInputValue(typeof value === 'string' || value instanceof Date ? value : null)
      if (dateInput) return formatDate(dateInput)
    }

    if (typeof value === 'object') {
      return JSON.stringify(value)
    }

    return String(value)
  }

  const isFieldValueEqual = (key: string, a: unknown, b: unknown): boolean => {
    const cleanA = cleanValue(a)
    const cleanB = cleanValue(b)

    if (cleanA === cleanB) return true

    const domainEqual = valuesEqual?.(key, cleanA, cleanB)
    if (domainEqual !== undefined) return domainEqual

    if (isDateField(key)) {
      const dateA = toDateInputValue(typeof cleanA === 'string' || cleanA instanceof Date ? cleanA : null)
      const dateB = toDateInputValue(typeof cleanB === 'string' || cleanB instanceof Date ? cleanB : null)
      if (dateA && dateB) return dateA === dateB
    }

    if (typeof cleanA === 'boolean' || typeof cleanB === 'boolean') {
      return Boolean(cleanA) === Boolean(cleanB)
    }

    if (typeof cleanA === 'number' || typeof cleanB === 'number' || isCurrencyField(key)) {
      const numA = Number(cleanA)
      const numB = Number(cleanB)
      if (!isNaN(numA) && !isNaN(numB)) return numA === numB
    }

    return String(cleanA).trim() === String(cleanB).trim()
  }

  return {
    isDateField,
    isCurrencyField,
    formatFieldName,
    formatFieldValue,
    isFieldValueEqual,
  }
}

export interface ParsedFieldDiffEntry {
  before: unknown
  after: unknown
  hasBefore: boolean
}

/**
 * Supports both `{ key: value }` and `{ key: { before, after } }` change maps.
 */
export function parseFieldDiffEntry(value: unknown): ParsedFieldDiffEntry {
  if (value && typeof value === 'object' && !Array.isArray(value) && ('before' in value || 'after' in value)) {
    const diff = value as { before?: unknown; after?: unknown }
    return {
      before: diff.before !== undefined ? diff.before : '-',
      after: diff.after !== undefined ? diff.after : '-',
      hasBefore: diff.before !== undefined,
    }
  }

  return { before: '-', after: value, hasBefore: false }
}

/** Parses a JSON string change map while returning null for malformed input. */
export function parseObjectChanges<T extends Record<string, unknown> = Record<string, unknown>>(
  changes: unknown,
): T | null {
  if (!changes) return null
  if (typeof changes === 'string') {
    try {
      const parsed = JSON.parse(changes) as unknown
      return parsed && typeof parsed === 'object' ? (parsed as T) : null
    } catch {
      return null
    }
  }
  return typeof changes === 'object' ? (changes as T) : null
}
