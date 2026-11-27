import type { Expense, Member } from '../types'
import { formatPaise } from './money'
import { computeShares } from './split'

export interface MemberBalance {
  member: Member
  /** Paise this member paid for others and themselves. */
  paid: number
  /** Paise of all the expenses this member is part of. */
  share: number
  /** paid - share. Positive means they get money back. */
  balance: number
}

/**
 * Every member's balance across all expenses. Because each expense's shares
 * add up to its amount, the balances always add up to exactly 0.
 */
export function computeBalances(
  members: readonly Member[],
  expenses: readonly Expense[],
): MemberBalance[] {
  const tripOrder = members.map((member) => member.id)
  const paid = new Map<string, number>()
  const share = new Map<string, number>()

  for (const expense of expenses) {
    paid.set(expense.paidBy, (paid.get(expense.paidBy) ?? 0) + expense.amount)
    const shares = computeShares(expense, tripOrder)
    for (const [memberId, amount] of Object.entries(shares)) {
      share.set(memberId, (share.get(memberId) ?? 0) + amount)
    }
  }

  return members.map((member) => {
    const memberPaid = paid.get(member.id) ?? 0
    const memberShare = share.get(member.id) ?? 0
    return { member, paid: memberPaid, share: memberShare, balance: memberPaid - memberShare }
  })
}

export type BalanceStatus = 'getsBack' | 'owes' | 'settled'

export function balanceStatus(balance: number): BalanceStatus {
  if (balance > 0) return 'getsBack'
  if (balance < 0) return 'owes'
  return 'settled'
}

/** "gets back ₹1,200.00", "owes ₹300.00" or "settled up". */
export function describeBalance(balance: number): string {
  switch (balanceStatus(balance)) {
    case 'getsBack':
      return `gets back ${formatPaise(balance)}`
    case 'owes':
      return `owes ${formatPaise(-balance)}`
    case 'settled':
      return 'settled up'
  }
}
