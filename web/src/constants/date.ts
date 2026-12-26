export const MONTH_OPTIONS = [
  { value: 1, label: 'Januari' },
  { value: 2, label: 'Februari' },
  { value: 3, label: 'Maret' },
  { value: 4, label: 'April' },
  { value: 5, label: 'Mei' },
  { value: 6, label: 'Juni' },
  { value: 7, label: 'Juli' },
  { value: 8, label: 'Agustus' },
  { value: 9, label: 'September' },
  { value: 10, label: 'Oktober' },
  { value: 11, label: 'November' },
  { value: 12, label: 'Desember' },
] as const

export const MONTH_SHORT_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const

export const MONTH_FULL_NAMES = [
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
] as const

export function getMonthName(month: number, short: boolean = false): string {
  const names = short ? MONTH_SHORT_NAMES : MONTH_FULL_NAMES
  return names[month - 1] || ''
}

export function getCurrentYear(): number {
  return new Date().getFullYear()
}

export function getYearOptions(startYear?: number, endYear?: number): number[] {
  const currentYear = getCurrentYear()
  const start = startYear || 2025
  const end = endYear || currentYear + 1

  const years: number[] = []
  for (let year = end; year >= start; year--) {
    years.push(year)
  }
  return years
}
