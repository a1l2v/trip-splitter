import type { MemberBalance } from './balances'
import type { Member } from '../types'

export interface Payment {
  from: Member
  to: Member
  /** Paise. */
  amount: number
}

/**
 * A short list of payments that leaves every balance at zero. Each step, the
 * person who owes the most pays the person owed the most, as much as one of
 * them needs. That clears at least one person per payment, so there are
 * never more payments than people minus one. Balances must add up to zero,
 * which computeBalances guarantees.
 */
export function settleUp(balances: readonly MemberBalance[]): Payment[] {
  const owing = balances.filter((b) => b.balance < 0).map((b) => ({ member: b.member, left: -b.balance }))
  const owed = balances.filter((b) => b.balance > 0).map((b) => ({ member: b.member, left: b.balance }))
  const payments: Payment[] = []

  for (;;) {
    // Biggest first; ties keep trip order, since sort is stable.
    owing.sort((a, b) => b.left - a.left)
    owed.sort((a, b) => b.left - a.left)
    const debtor = owing[0]
    const creditor = owed[0]
    if (debtor === undefined || creditor === undefined || debtor.left === 0 || creditor.left === 0) break
    const amount = Math.min(debtor.left, creditor.left)
    payments.push({ from: debtor.member, to: creditor.member, amount })
    debtor.left -= amount
    creditor.left -= amount
  }
  return payments
}
