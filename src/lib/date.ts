const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Today's date in the user's time zone, as YYYY-MM-DD. */
export function todayISO(now: Date = new Date()): string {
  const year = String(now.getFullYear())
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** True for a real calendar date in YYYY-MM-DD form ("2026-02-30" is false). */
export function isValidISODate(value: string): boolean {
  const match = ISO_DATE.exec(value)
  if (!match) return false
  const [, year = '', month = '', day = ''] = match
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)))
  return (
    date.getUTCFullYear() === Number(year) &&
    date.getUTCMonth() === Number(month) - 1 &&
    date.getUTCDate() === Number(day)
  )
}

/** "2026-03-12" -> "12 Mar 2026". */
export function formatDate(value: string): string {
  const match = ISO_DATE.exec(value)
  if (!match) return value
  const [, year = '', month = '', day = ''] = match
  const monthName = MONTHS[Number(month) - 1] ?? month
  return `${String(Number(day))} ${monthName} ${year}`
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/** "2026-03-14" -> "Sat, 14 Mar 2026", for the day headings in the expense list. */
export function formatDayHeading(value: string): string {
  if (!isValidISODate(value)) return value
  return `${WEEKDAYS[weekdayIndex(value)] ?? ''}, ${formatDate(value)}`
}

/**
 * "12 – 15 Mar 2026", "28 Feb – 3 Mar 2026" or "30 Dec 2025 – 2 Jan 2026":
 * the shared month and year are only written once.
 */
export function formatDateRange(from: string, to: string): string {
  if (from === to) return formatDate(from)
  const [fromDay = '', fromMonth = '', fromYear = ''] = formatDate(from).split(' ')
  const end = formatDate(to)
  if (end.endsWith(`${fromMonth} ${fromYear}`)) return `${fromDay} – ${end}`
  if (end.endsWith(fromYear)) return `${fromDay} ${fromMonth} – ${end}`
  return `${formatDate(from)} – ${end}`
}

const LONG_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

/** A calendar month. `month` counts from 0, like Date. */
export interface CalendarMonth {
  year: number
  month: number
}

/** The month a YYYY-MM-DD date falls in. Invalid input gives January 1970. */
export function monthOf(value: string): CalendarMonth {
  const match = ISO_DATE.exec(value)
  if (!match) return { year: 1970, month: 0 }
  const [, year = '', month = ''] = match
  return { year: Number(year), month: Number(month) - 1 }
}

/** Moves a month forward or back; `addMonths({2026, 0}, -1)` is December 2025. */
export function addMonths({ year, month }: CalendarMonth, count: number): CalendarMonth {
  const date = new Date(Date.UTC(year, month + count, 1))
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() }
}

/** -1, 0 or 1, comparing two months. */
export function compareMonths(a: CalendarMonth, b: CalendarMonth): number {
  return Math.sign(a.year * 12 + a.month - (b.year * 12 + b.month))
}

function toISO(date: Date): string {
  const year = String(date.getUTCFullYear())
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Adds whole days to a YYYY-MM-DD date. */
export function addDays(value: string, count: number): string {
  const { year, month } = monthOf(value)
  const day = Number(value.slice(8, 10))
  return toISO(new Date(Date.UTC(year, month, day + count)))
}

/** The day of the week, with Monday as 0 and Sunday as 6. */
export function weekdayIndex(value: string): number {
  const { year, month } = monthOf(value)
  const day = Number(value.slice(8, 10))
  return (new Date(Date.UTC(year, month, day)).getUTCDay() + 6) % 7
}

/**
 * The weeks of a month, Monday first. Cells outside the month are null,
 * so every week has exactly seven entries.
 */
export function monthWeeks({ year, month }: CalendarMonth): (string | null)[][] {
  const first = toISO(new Date(Date.UTC(year, month, 1)))
  const dayCount = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const cells: (string | null)[] = Array.from({ length: weekdayIndex(first) }, () => null)
  for (let day = 0; day < dayCount; day += 1) cells.push(addDays(first, day))
  while (cells.length % 7 !== 0) cells.push(null)

  const weeks: (string | null)[][] = []
  for (let start = 0; start < cells.length; start += 7) weeks.push(cells.slice(start, start + 7))
  return weeks
}

/** "January 2026". */
export function formatMonth({ year, month }: CalendarMonth): string {
  return `${LONG_MONTHS[month] ?? String(month + 1)} ${String(year)}`
}

/** "2026-01-10" -> "10 January 2026". */
export function formatLongDate(value: string): string {
  const { year, month } = monthOf(value)
  return `${String(Number(value.slice(8, 10)))} ${formatMonth({ year, month })}`
}
