export interface Member {
  id: string
  name: string
}

export type Category = 'Food' | 'Travel' | 'Stay' | 'Activities' | 'Other'

export const CATEGORIES: readonly Category[] = ['Food', 'Travel', 'Stay', 'Activities', 'Other']

export function isCategory(value: string): value is Category {
  return CATEGORIES.some((category) => category === value)
}

/** Split equally between the listed members. */
export interface EqualSplit {
  type: 'equal'
  memberIds: string[]
}

/** Each member's share in paise. */
export interface ExactSplit {
  type: 'exact'
  shares: Record<string, number>
}

/** Each member's share in percent, up to 2 decimals (33.33 means 33.33%). */
export interface PercentSplit {
  type: 'percent'
  shares: Record<string, number>
}

export type Split = EqualSplit | ExactSplit | PercentSplit

export type SplitType = Split['type']

export interface Expense {
  id: string
  description: string
  /** Integer number of paise: ₹1,250.50 is 125050. */
  amount: number
  /** A member id. */
  paidBy: string
  /** YYYY-MM-DD */
  date: string
  category: Category
  split: Split
}

/** An expense before the store has given it an id. */
export type ExpenseDraft = Omit<Expense, 'id'>

export interface TripData {
  members: Member[]
  expenses: Expense[]
}
