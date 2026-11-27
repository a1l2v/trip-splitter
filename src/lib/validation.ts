import { isCategory } from '../types'
import type { ExpenseDraft, Member, Split, SplitType } from '../types'
import { isValidISODate } from './date'
import {
  basisPointsToPercent,
  formatBasisPoints,
  formatPaise,
  parseAmount,
  parsePercent,
  parseShareAmount,
} from './money'
import type { ParseResult } from './money'

export const DESCRIPTION_MAX_LENGTH = 60

/** What the form holds: raw strings exactly as the user typed them. */
export interface ExpenseFormValues {
  description: string
  amount: string
  paidBy: string
  date: string
  category: string
  splitType: SplitType
  /** Members ticked for an equal split. */
  equalMemberIds: string[]
  /** Rupee amounts typed per member for an exact split. */
  exactShares: Record<string, string>
  /** Percentages typed per member for a percent split. */
  percentShares: Record<string, string>
}

export interface ExpenseFormErrors {
  description?: string
  amount?: string
  paidBy?: string
  date?: string
  category?: string
  /** A problem with the split as a whole, e.g. "₹12.50 left to assign". */
  split?: string
  /** Problems with one member's exact or percent input, keyed by member id. */
  shares?: Record<string, string>
}

export type ValidationResult =
  | { ok: true; expense: ExpenseDraft }
  | { ok: false; errors: ExpenseFormErrors }

export function emptyFormValues(members: readonly Member[], today: string): ExpenseFormValues {
  return {
    description: '',
    amount: '',
    paidBy: '',
    date: today,
    category: '',
    splitType: 'equal',
    equalMemberIds: members.map((member) => member.id),
    exactShares: {},
    percentShares: {},
  }
}

/**
 * How far an exact or percent split is from adding up. `unknown` means we
 * can't tell yet, because the amount or one of the shares is not a number.
 */
export type SplitDifference = { status: 'complete' } | { status: 'left' | 'over'; message: string }

export type SplitProgress = { status: 'unknown' } | SplitDifference

interface ParsedShares {
  values: Record<string, number>
  errors: Record<string, string>
  total: number
}

function parseShares(
  raw: Record<string, string>,
  memberIds: readonly string[],
  parse: (input: string) => ParseResult,
): ParsedShares {
  const parsed: ParsedShares = { values: {}, errors: {}, total: 0 }
  for (const memberId of memberIds) {
    const result = parse(raw[memberId] ?? '')
    if (result.ok) {
      parsed.values[memberId] = result.value
      parsed.total += result.value
    } else {
      parsed.errors[memberId] = result.error
    }
  }
  return parsed
}

function hasErrors(errors: Record<string, string>): boolean {
  return Object.keys(errors).length > 0
}

function progressFromDifference(
  difference: number,
  format: (value: number) => string,
  overLabel: string,
): SplitDifference {
  if (difference === 0) return { status: 'complete' }
  if (difference > 0) return { status: 'left', message: `${format(difference)} left to assign` }
  return { status: 'over', message: `${format(-difference)} ${overLabel}` }
}

export function exactSplitProgress(
  values: Pick<ExpenseFormValues, 'amount' | 'exactShares'>,
  memberIds: readonly string[],
): SplitProgress {
  const amount = parseAmount(values.amount)
  const shares = parseShares(values.exactShares, memberIds, parseShareAmount)
  if (!amount.ok || hasErrors(shares.errors)) return { status: 'unknown' }
  return progressFromDifference(amount.value - shares.total, formatPaise, 'over the total')
}

export function percentSplitProgress(
  values: Pick<ExpenseFormValues, 'percentShares'>,
  memberIds: readonly string[],
): SplitProgress {
  const shares = parseShares(values.percentShares, memberIds, parsePercent)
  if (hasErrors(shares.errors)) return { status: 'unknown' }
  return progressFromDifference(10_000 - shares.total, formatBasisPoints, 'over 100%')
}

/**
 * How much of the expense the shares cover so far, from 0 to 1, for the
 * progress bar behind the "left to assign" pill. Null when we can't tell yet.
 */
export function assignedFraction(
  kind: 'exact' | 'percent',
  values: Pick<ExpenseFormValues, 'amount' | 'exactShares' | 'percentShares'>,
  memberIds: readonly string[],
): number | null {
  const shares =
    kind === 'exact'
      ? parseShares(values.exactShares, memberIds, parseShareAmount)
      : parseShares(values.percentShares, memberIds, parsePercent)
  if (hasErrors(shares.errors)) return null
  let whole = 10_000 // 100% in basis points
  if (kind === 'exact') {
    const amount = parseAmount(values.amount)
    if (!amount.ok) return null
    whole = amount.value
  }
  if (whole <= 0) return null
  return Math.min(1, shares.total / whole)
}

/** Keeps only the members with a non-zero share, so "3 people" counts real participants. */
function nonZero(values: Record<string, number>, toStored: (value: number) => number) {
  const result: Record<string, number> = {}
  for (const [memberId, value] of Object.entries(values)) {
    if (value > 0) result[memberId] = toStored(value)
  }
  return result
}

function validateSplit(
  values: ExpenseFormValues,
  memberIds: readonly string[],
  amountPaise: number | null,
): { split: Split | null; error?: string; shares?: Record<string, string> } {
  switch (values.splitType) {
    case 'equal': {
      const selected = memberIds.filter((id) => values.equalMemberIds.includes(id))
      if (selected.length === 0) return { split: null, error: 'Select at least one member' }
      return { split: { type: 'equal', memberIds: selected } }
    }
    case 'exact': {
      const shares = parseShares(values.exactShares, memberIds, parseShareAmount)
      if (hasErrors(shares.errors)) return { split: null, shares: shares.errors }
      // Without a valid amount we can't say what is left; the amount field shows its own error.
      if (amountPaise === null) return { split: null }
      const progress = progressFromDifference(amountPaise - shares.total, formatPaise, 'over the total')
      if (progress.status !== 'complete') return { split: null, error: progress.message }
      return { split: { type: 'exact', shares: nonZero(shares.values, (paise) => paise) } }
    }
    case 'percent': {
      const shares = parseShares(values.percentShares, memberIds, parsePercent)
      if (hasErrors(shares.errors)) return { split: null, shares: shares.errors }
      const progress = progressFromDifference(10_000 - shares.total, formatBasisPoints, 'over 100%')
      if (progress.status !== 'complete') return { split: null, error: progress.message }
      return { split: { type: 'percent', shares: nonZero(shares.values, basisPointsToPercent) } }
    }
  }
}

/**
 * Checks every field and returns either a ready-to-save expense or an error
 * for every field that breaks a rule. `today` is YYYY-MM-DD.
 */
export function validateExpenseForm(
  values: ExpenseFormValues,
  members: readonly Member[],
  today: string,
): ValidationResult {
  const errors: ExpenseFormErrors = {}
  const memberIds = members.map((member) => member.id)

  const description = values.description.trim()
  if (description === '') errors.description = 'Description is required'
  else if (description.length > DESCRIPTION_MAX_LENGTH) {
    errors.description = `Description must be at most ${DESCRIPTION_MAX_LENGTH} characters`
  }

  const amount = parseAmount(values.amount)
  if (!amount.ok) errors.amount = amount.error

  if (values.paidBy === '') errors.paidBy = 'Choose who paid'
  else if (!memberIds.includes(values.paidBy)) errors.paidBy = 'Choose a member of the trip'

  if (values.date === '') errors.date = 'Date is required'
  else if (!isValidISODate(values.date)) errors.date = 'Enter a valid date'
  else if (values.date > today) errors.date = 'Date cannot be in the future'

  const category = values.category
  if (category === '') errors.category = 'Choose a category'
  else if (!isCategory(category)) errors.category = 'Choose one of the listed categories'

  const split = validateSplit(values, memberIds, amount.ok ? amount.value : null)
  if (split.error !== undefined) errors.split = split.error
  if (split.shares !== undefined) errors.shares = split.shares

  if (
    Object.keys(errors).length > 0 ||
    !amount.ok ||
    split.split === null ||
    !isCategory(category)
  ) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    expense: {
      description,
      amount: amount.value,
      paidBy: values.paidBy,
      date: values.date,
      category,
      split: split.split,
    },
  }
}
