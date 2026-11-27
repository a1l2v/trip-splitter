import { isCategory } from '../types'
import type { Expense, Member, Split, TripData } from '../types'
import { isValidISODate } from './date'
import { percentToBasisPoints } from './money'

export const STORAGE_KEY = 'trip-splitter:v1'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function parseMember(value: unknown): Member | null {
  if (!isRecord(value)) return null
  const { id, name } = value
  if (typeof id !== 'string' || typeof name !== 'string') return null
  return { id, name }
}

function parseNumberRecord(value: unknown): Record<string, number> | null {
  if (!isRecord(value)) return null
  const result: Record<string, number> = {}
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry !== 'number' || !Number.isFinite(entry) || entry < 0) return null
    result[key] = entry
  }
  return result
}

function parseSplit(value: unknown): Split | null {
  if (!isRecord(value)) return null
  switch (value.type) {
    case 'equal': {
      const { memberIds } = value
      if (!Array.isArray(memberIds)) return null
      const ids = memberIds.filter((id): id is string => typeof id === 'string')
      if (ids.length !== memberIds.length || ids.length === 0) return null
      return { type: 'equal', memberIds: ids }
    }
    case 'exact':
    case 'percent': {
      const shares = parseNumberRecord(value.shares)
      if (shares === null || Object.keys(shares).length === 0) return null
      return { type: value.type, shares }
    }
    default:
      return null
  }
}

/** Checks the money rules that keep balances adding up to 0. */
function splitIsConsistent(split: Split, amount: number, memberIds: ReadonlySet<string>): boolean {
  const ids = split.type === 'equal' ? split.memberIds : Object.keys(split.shares)
  if (!ids.every((id) => memberIds.has(id))) return false
  switch (split.type) {
    case 'equal':
      return true
    case 'exact': {
      const values = Object.values(split.shares)
      return values.every(Number.isSafeInteger) && values.reduce((a, b) => a + b, 0) === amount
    }
    case 'percent':
      return Object.values(split.shares).reduce((sum, p) => sum + percentToBasisPoints(p), 0) === 10_000
  }
}

function parseExpense(value: unknown, memberIds: ReadonlySet<string>): Expense | null {
  if (!isRecord(value)) return null
  const { id, description, amount, paidBy, date, category } = value
  const split = parseSplit(value.split)
  if (
    typeof id !== 'string' ||
    typeof description !== 'string' ||
    !isNonNegativeInteger(amount) ||
    amount === 0 ||
    typeof paidBy !== 'string' ||
    !memberIds.has(paidBy) ||
    typeof date !== 'string' ||
    !isValidISODate(date) ||
    typeof category !== 'string' ||
    !isCategory(category) ||
    split === null ||
    !splitIsConsistent(split, amount, memberIds)
  ) {
    return null
  }
  return { id, description, amount, paidBy, date, category, split }
}

/**
 * Turns untrusted JSON (from localStorage or the sample file) into TripData.
 * Returns null if anything is missing or wrong, so the caller can fall back.
 */
export function parseTripData(value: unknown): TripData | null {
  if (!isRecord(value) || !Array.isArray(value.members) || !Array.isArray(value.expenses)) {
    return null
  }

  const members: Member[] = []
  for (const raw of value.members) {
    const member = parseMember(raw)
    if (member === null) return null
    members.push(member)
  }
  const memberIds = new Set(members.map((member) => member.id))
  if (memberIds.size !== members.length) return null

  const expenses: Expense[] = []
  for (const raw of value.expenses) {
    const expense = parseExpense(raw, memberIds)
    if (expense === null) return null
    expenses.push(expense)
  }
  if (new Set(expenses.map((expense) => expense.id)).size !== expenses.length) return null

  return { members, expenses }
}

/** Reads saved data, or returns `fallback` if nothing is saved or it can't be read. */
export function loadTripData(storage: Pick<Storage, 'getItem'> | null, fallback: TripData): TripData {
  if (storage === null) return fallback
  try {
    const saved = storage.getItem(STORAGE_KEY)
    if (saved === null) return fallback
    const parsed: unknown = JSON.parse(saved)
    return parseTripData(parsed) ?? fallback
  } catch {
    // Storage blocked or JSON corrupted: start from the sample data.
    return fallback
  }
}

export function saveTripData(storage: Pick<Storage, 'setItem'>, data: TripData): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(data))
}
