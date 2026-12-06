export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1)
}

export function capitalizeWords(str: string): string {
  return toTitleCase(str)
}

export function toTitleCase(str: string): string {
  return str
    .toLowerCase()
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export function toCamelCase(str: string): string {
  return str.toLowerCase().replace(/[^a-zA-Z0-9]+(.)/g, (_, char) => char.toUpperCase())
}

export function toSnakeCase(str: string): string {
  return str
    .replace(/([A-Z])/g, '_$1')
    .toLowerCase()
    .replace(/^_/, '')
}

export function toKebabCase(str: string): string {
  return str
    .replace(/([A-Z])/g, '-$1')
    .toLowerCase()
    .replace(/^-/, '')
}

/**
 * Format license plate to typical Indonesian style: Prefix(Letters) Numbers Suffix(Letters)
 * e.g., 'B1234XYZ' -> 'B 1234 XYZ', 'B1234XYZ-2' -> 'B 1234 XYZ-2'
 */
export function formatLicensePlate(plate: any): string {
  if (!plate) return ''
  const plateStr = String(plate).trim().toUpperCase()
  if (plateStr.includes('-')) {
    const parts = plateStr.split('-')
    const base = parts[0]
    const suffix = parts.slice(1).join('-')
    const cleanBase = base.replace(/[^A-Za-z0-9]/g, '')
    const match = cleanBase.match(/^([A-Z]+)(\d+)?([A-Z]+)?$/)
    const formattedBase = match ? [match[1], match[2], match[3]].filter(Boolean).join(' ') : cleanBase
    return `${formattedBase}-${suffix}`
  }
  const clean = plateStr.replace(/[^A-Za-z0-9]/g, '')
  const match = clean.match(/^([A-Z]+)(\d+)?([A-Z]+)?$/)
  if (match) {
    const [, prefix, numbers, suffix] = match
    return [prefix, numbers, suffix].filter(Boolean).join(' ')
  }
  return clean
}

/**
 * Clean license plate before sending to backend (remove spaces, uppercase, preserve hyphens)
 * e.g., 'B 1234 XYZ' -> 'B1234XYZ', 'B 1234 XYZ-2' -> 'B1234XYZ-2'
 */
export function unformatLicensePlate(plate: any): string {
  if (!plate) return ''
  return String(plate)
    .replace(/[^A-Za-z0-9-]/g, '')
    .toUpperCase()
}

export interface UserLike {
  first_name?: string
  last_name?: string
  username?: string
}

/**
 * Extract full name or username from user object.
 * Returns fallback (default '-') if user object is nil or empty.
 */
export function getUserFullName(user?: UserLike | null, fallback = '-'): string {
  if (!user) return fallback
  const fullName = `${user.first_name || ''} ${user.last_name || ''}`.trim()
  return fullName || user.username || fallback
}

/**
 * Format an SF disbursement ID and date into a formal document reference number.
 * e.g., (12, '2026-09-10') -> 'SF-20260910-000012'
 */
export function formatSFNumber(id?: number | string | null, date?: string | Date | null): string {
  if (!id) return '-'
  const numId = String(id).padStart(6, '0')
  if (!date) {
    return `SF-${numId}`
  }
  let yyyymmdd = ''
  if (typeof date === 'string') {
    const cleanDate = date.slice(0, 10).replace(/-/g, '')
    if (/^\d{8}$/.test(cleanDate)) {
      yyyymmdd = cleanDate
    }
  }
  if (!yyyymmdd) {
    const d = typeof date === 'string' ? new Date(date) : date
    if (!isNaN(d.getTime())) {
      const year = d.getFullYear()
      const month = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      yyyymmdd = `${year}${month}${day}`
    }
  }
  return yyyymmdd ? `SF-${yyyymmdd}-${numId}` : `SF-${numId}`
}

export interface StockUnitLike {
  brand_name?: string
  brand?: { name?: string }
  series?: string
  year?: number | string
  license_plate?: string
}

/**
 * Format stock unit details into a clean descriptive label.
 * Handles both flat (e.g. brand_name) and nested (e.g. brand.name) relations.
 *
 * @example
 * formatStockUnitLabel({ brand_name: 'Toyota', series: 'Avanza 1.3 G', year: 2021 })
 * // 'Toyota Avanza 1.3 G (2021)'
 * formatStockUnitLabel({ brand: { name: 'Honda' }, series: 'HR-V', license_plate: 'B1234XYZ' }, { includePlate: true })
 * // 'B 1234 XYZ - Honda HR-V'
 */
export function formatStockUnitLabel(
  unit?: StockUnitLike | null,
  options: { includePlate?: boolean; includeYear?: boolean; fallback?: string } = {},
): string {
  const { includePlate = false, includeYear = true, fallback = '-' } = options
  if (!unit) return fallback

  const brand = (unit.brand?.name || unit.brand_name || '').trim()
  const series = (unit.series || '').trim()
  const nameParts = [brand, series].filter(Boolean).join(' ')
  const yearStr = includeYear && unit.year ? `(${unit.year})` : ''

  const baseLabel = [nameParts, yearStr].filter(Boolean).join(' ').trim()

  if (includePlate && unit.license_plate) {
    const formattedPlate = formatLicensePlate(unit.license_plate)
    return baseLabel ? `${formattedPlate} - ${baseLabel}` : formattedPlate
  }

  return baseLabel || fallback
}
