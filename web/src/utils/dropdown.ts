/**
 * Standardized dropdown utilities for communication between frontend and Go backend.
 */

export interface FormOption {
  value: any
  label: string
  [key: string]: any
}

/**
 * Extract primitive value (number, string, or null) from a dropdown option or raw value.
 */
export function getOptionValue<T = any>(val: any): T | null {
  if (val === null || val === undefined) return null
  if (typeof val === 'object' && 'value' in val) {
    const raw = val.value
    if (raw === null || raw === undefined || raw === '') return null
    return raw as T
  }
  if (val === '') return null
  return val as T
}

/**
 * Extract primitive number ID from dropdown option or raw value.
 * Returns valid number (e.g. 2 for "2" or 2), or null if empty/invalid.
 */
export function getNumericOptionValue(val: any): number | null {
  const raw = getOptionValue(val)
  if (raw === null || raw === undefined || raw === '') return null
  if (typeof raw === 'boolean') return null
  const num = Number(raw)
  return isNaN(num) ? null : num
}

/**
 * Convert backend DropdownItem ({ id, label }) to standard React Select Option ({ value, label }).
 */
export function toSelectOption(item: {
  id?: number | string
  label?: string
  name?: string
  username?: string
  [key: string]: any
}): FormOption {
  const idVal = item.id !== undefined ? item.id : ''
  const labelVal = item.label || item.name || item.username || String(idVal)
  return {
    ...item,
    value: idVal,
    label: labelVal,
  }
}

/**
 * Convert an array of backend DropdownItems or raw objects to standard FormOptions.
 */
export function toSelectOptions(
  items?: ReadonlyArray<{ id?: number | string; label?: string; name?: string; username?: string }> | null,
): FormOption[] {
  if (!items || !Array.isArray(items)) return []
  return items.map(toSelectOption)
}

/**
 * Loose stringified comparison between option value and form state value.
 * Ensures numeric 1 matches string '1'.
 */
export function isOptionMatch(optionVal: any, targetVal: any): boolean {
  if (optionVal === targetVal) return true
  if (optionVal === null || optionVal === undefined || targetVal === null || targetVal === undefined) {
    return false
  }
  return String(optionVal) === String(targetVal)
}

/**
 * Find matching FormOption from options array for target primitive value or object.
 */
export function findMatchingOption(options: FormOption[] = [], targetVal: any): FormOption | null {
  if (targetVal === null || targetVal === undefined) {
    return null
  }

  const rawVal =
    typeof targetVal === 'object' && targetVal !== null && 'value' in targetVal ? targetVal.value : targetVal

  if (options && options.length > 0) {
    const match = options.find((opt) => opt.value === rawVal || String(opt.value) === String(rawVal))
    if (match) {
      return match
    }
  }

  if (typeof targetVal === 'object' && targetVal !== null && 'value' in targetVal && 'label' in targetVal) {
    return targetVal as FormOption
  }

  if (targetVal !== '' && rawVal !== '' && rawVal !== null && rawVal !== undefined) {
    return { value: rawVal, label: String(rawVal) }
  }

  return null
}

/**
 * Resolves a selectable option for form hydration from either a nested relation object or a fallback ID.
 */
export function resolveOption<T extends { id?: number | string; name?: string; label?: string }>(
  entity?: T | null,
  fallbackId?: number | string | null,
  labelFormatter?: (item: T) => string,
): FormOption | null {
  if (entity && entity.id !== undefined && entity.id !== null && entity.id !== '') {
    const label = labelFormatter ? labelFormatter(entity) : entity.label || entity.name || `#${entity.id}`
    const rawId = entity.id
    const numId = Number(rawId)
    const val = typeof rawId === 'number' ? rawId : !isNaN(numId) && String(rawId).trim() !== '' ? numId : rawId
    return {
      value: val,
      label: label || `#${entity.id}`,
    }
  }
  if (
    fallbackId !== undefined &&
    fallbackId !== null &&
    String(fallbackId).trim() !== '' &&
    String(fallbackId) !== '0'
  ) {
    const numFallback = Number(fallbackId)
    const val = typeof fallbackId === 'number' ? fallbackId : !isNaN(numFallback) ? numFallback : fallbackId
    return {
      value: val,
      label: `#${fallbackId}`,
    }
  }
  return null
}
