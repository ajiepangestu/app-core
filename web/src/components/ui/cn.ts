export function cn(...inputs: (string | boolean | null | undefined | false)[]): string {
  return inputs.filter((v): v is string => typeof v === 'string' && v.trim().length > 0).join(' ')
}
