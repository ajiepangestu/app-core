export function formatCurrency(
  amount: number | null | undefined,
  currency: string = 'IDR',
  locale: string = 'id-ID',
): string {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(0)
  }

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function parseCurrency(value: any): string {
  return formatCurrencyInput(value)
}

export function parseCurrencyString(value: any): number {
  return Math.floor(parseNumberString(value))
}

export function formatDisplayCurrency(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '0'
  const num = typeof value === 'number' ? value : parseNumberString(value)
  return formatNumber(num)
}

export function formatMillions(value: number | null | undefined, options?: { truncateDecimals?: boolean }): string {
  if (value === null || value === undefined || isNaN(value) || value === 0) return '-'
  const rawMillions = Number(value) / 1_000_000
  const millions = options?.truncateDecimals ? Math.trunc(rawMillions) : rawMillions
  return millions.toLocaleString('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: options?.truncateDecimals ? 0 : 2,
  })
}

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
export function formatCurrencyInput(value: any): string {
  if (value === null || value === undefined || value === '') {
    return '0'
  }

  let strVal = String(value)
  if (typeof value === 'number') {
    strVal = String(Math.floor(value))
  } else {
    // Strip trailing decimal (.00 or .0) ONLY if it's a raw database float string (>= 1000)
    // to avoid corrupting user typing backspaces (e.g. "1.00" from deleting "1.000")
    if (/^\d{4,}\.\d{1,2}$/.test(strVal)) {
      strVal = strVal.split('.')[0]
    }
  }

  const cleanValue = strVal.replace(/[^\d]/g, '')

  if (!cleanValue || cleanValue === '0') {
    return '0'
  }

  const withoutLeadingZeros = cleanValue.replace(/^0+/, '')
  return withoutLeadingZeros.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/**
 * Format general numbers/quantities with thousand separators.
 * @example formatNumber(1500) -> "1.500"
 */
export function formatNumber(value: number | null | undefined, locale: string = 'id-ID'): string {
  if (value === null || value === undefined || isNaN(value)) {
    return '0'
  }
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
  }).format(value)
}

/**
 * Unmasks formatted number strings into clean primitive numbers for API payloads.
 * Strips thousand separator dots and converts comma decimals to dots.
 * @example parseNumberString("1.500,5") -> 1500.5
 */
export function parseNumberString(value: any): number {
  if (value === null || value === undefined || value === '') {
    return 0
  }
  if (typeof value === 'number') {
    return value
  }
  const clean = String(value).trim().replace(/\./g, '').replace(/,/g, '.')
  const num = parseFloat(clean)
  return isNaN(num) ? 0 : num
}
