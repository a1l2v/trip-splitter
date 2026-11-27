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
