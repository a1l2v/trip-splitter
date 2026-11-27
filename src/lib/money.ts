/** ₹10,00,000 in paise. */
export const MAX_AMOUNT_PAISE = 100_000_000

export type ParseResult = { ok: true; value: number } | { ok: false; error: string }

/**
 * A decimal number typed by the user, read digit by digit so we never go
 * through floating point. `hundredths` is the absolute value in hundredths
 * (paise for money, basis points for percentages) and is only exact when
 * `decimals <= 2`.
 */
interface ParsedDecimal {
  negative: boolean
  isZero: boolean
  decimals: number
  hundredths: number
}

const DECIMAL_PATTERN = /^(-?)(\d*)(?:\.(\d*))?$/

/** Returns null for an empty input, 'invalid' when it is not a number. */
export function parseDecimal(raw: string): ParsedDecimal | 'invalid' | null {
  // Allow "1,250.50" as well as "1250.50".
  const input = raw.trim().replaceAll(',', '')
  if (input === '') return null

  const match = DECIMAL_PATTERN.exec(input)
  if (!match) return 'invalid'

  const [, sign = '', whole = '', fraction = ''] = match
  if (whole === '' && fraction === '') return 'invalid' // "-", "." or "-."

  const firstTwo = fraction.slice(0, 2).padEnd(2, '0')
  return {
    negative: sign === '-',
    isZero: /^0*$/.test(whole + fraction),
    decimals: fraction.length,
    hundredths: Number(whole === '' ? '0' : whole) * 100 + Number(firstTwo),
  }
}

/** Parses the expense amount field into paise. */
export function parseAmount(raw: string): ParseResult {
  const parsed = parseDecimal(raw)
  if (parsed === null) return { ok: false, error: 'Amount is required' }
  if (parsed === 'invalid') return { ok: false, error: 'Enter an amount in rupees, like 1250.50' }
  if (parsed.negative || parsed.isZero) return { ok: false, error: 'Amount must be more than ₹0' }
  if (parsed.decimals > 2) return { ok: false, error: 'Use at most 2 decimals' }
  if (parsed.hundredths > MAX_AMOUNT_PAISE) {
    return { ok: false, error: `Amount must be at most ${formatPaise(MAX_AMOUNT_PAISE)}` }
  }
  return { ok: true, value: parsed.hundredths }
}

/** Parses one member's share for an exact split into paise. Empty means ₹0. */
export function parseShareAmount(raw: string): ParseResult {
  const parsed = parseDecimal(raw)
  if (parsed === null) return { ok: true, value: 0 }
  if (parsed === 'invalid') return { ok: false, error: 'Enter an amount in rupees' }
  if (parsed.negative && !parsed.isZero) return { ok: false, error: 'Must be ₹0 or more' }
  if (parsed.decimals > 2) return { ok: false, error: 'Use at most 2 decimals' }
  if (parsed.hundredths > MAX_AMOUNT_PAISE) {
    return { ok: false, error: `Must be at most ${formatPaise(MAX_AMOUNT_PAISE)}` }
  }
  return { ok: true, value: parsed.hundredths }
}

/** Parses one member's percentage into basis points (33.33% is 3333). Empty means 0%. */
export function parsePercent(raw: string): ParseResult {
  const parsed = parseDecimal(raw)
  if (parsed === null) return { ok: true, value: 0 }
  if (parsed === 'invalid') return { ok: false, error: 'Enter a percentage' }
  if (parsed.negative && !parsed.isZero) return { ok: false, error: 'Must be between 0 and 100' }
  if (parsed.decimals > 2) return { ok: false, error: 'Use at most 2 decimals' }
  if (parsed.hundredths > 10_000) return { ok: false, error: 'Must be between 0 and 100' }
  return { ok: true, value: parsed.hundredths }
}

/** 33.33 -> 3333. Percentages are stored with at most 2 decimals. */
export function percentToBasisPoints(percent: number): number {
  return Math.round(percent * 100)
}

/** 3333 -> 33.33 */
export function basisPointsToPercent(basisPoints: number): number {
  return basisPoints / 100
}

/** Groups digits the Indian way: 12345678 -> "1,23,45,678". */
function groupIndian(digits: string): string {
  if (digits.length <= 3) return digits
  const lastThree = digits.slice(-3)
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',')
  return `${rest},${lastThree}`
}

/** 10000000 paise -> "₹1,00,000.00". Negative amounts get a leading minus. */
export function formatPaise(paise: number): string {
  const sign = paise < 0 ? '-' : ''
  const absolute = Math.abs(paise)
  const rupees = Math.floor(absolute / 100)
  const remainder = absolute % 100
  return `${sign}₹${groupIndian(String(rupees))}.${String(remainder).padStart(2, '0')}`
}

/** 1250 basis points -> "12.5%". */
export function formatBasisPoints(basisPoints: number): string {
  return `${String(basisPointsToPercent(basisPoints))}%`
}

/** Paise -> the plain text a user would type, e.g. 125050 -> "1250.50". */
export function paiseToInput(paise: number): string {
  return `${String(Math.floor(paise / 100))}.${String(paise % 100).padStart(2, '0')}`
}
