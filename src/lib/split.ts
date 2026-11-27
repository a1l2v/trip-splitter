import type { Expense, Split } from '../types'
import { percentToBasisPoints } from './money'

/** Paise owed by each member for one expense, keyed by member id. */
export type Shares = Record<string, number>

interface WeightedMember {
  memberId: string
  weight: number
}

/**
 * Divides `total` paise between members in proportion to their weights,
 * without losing or inventing a paisa.
 *
 * Everyone first gets their share rounded down. The paise left over go,
 * one each, to the members with the largest rounded-off remainder. When
 * remainders tie, the member who comes first in `members` wins.
 * Callers pass members in trip order, so for an equal split the extra
 * paise go to whoever is listed first in the trip.
 */
export function allocate(total: number, members: readonly WeightedMember[]): Shares {
  const weightSum = members.reduce((sum, member) => sum + member.weight, 0)
  if (weightSum <= 0) return {}

  // Integer maths only: total * weight stays well under 2^53
  // (at most 10^8 paise * 10^4 basis points).
  const entries = members.map((member, index) => {
    const product = total * member.weight
    return {
      memberId: member.memberId,
      index,
      share: Math.floor(product / weightSum),
      remainder: product % weightSum,
    }
  })

  let leftover = total - entries.reduce((sum, entry) => sum + entry.share, 0)
  const byRemainder = [...entries].sort((a, b) => b.remainder - a.remainder || a.index - b.index)
  for (const entry of byRemainder) {
    if (leftover === 0) break
    entry.share += 1
    leftover -= 1
  }

  const shares: Shares = {}
  for (const entry of entries) shares[entry.memberId] = entry.share
  return shares
}

/** Orders member ids the way they appear in the trip; unknown ids go last. */
function inTripOrder(memberIds: readonly string[], tripOrder: readonly string[]): string[] {
  const position = (id: string) => {
    const index = tripOrder.indexOf(id)
    return index === -1 ? Number.MAX_SAFE_INTEGER : index
  }
  return [...new Set(memberIds)].sort((a, b) => position(a) - position(b))
}

/** Works out how many paise each member owes for one expense. */
export function computeShares(
  expense: Pick<Expense, 'amount' | 'split'>,
  tripOrder: readonly string[],
): Shares {
  const { amount, split } = expense
  switch (split.type) {
    case 'equal':
      return allocate(
        amount,
        inTripOrder(split.memberIds, tripOrder).map((memberId) => ({ memberId, weight: 1 })),
      )
    case 'percent':
      return allocate(
        amount,
        inTripOrder(Object.keys(split.shares), tripOrder).map((memberId) => ({
          memberId,
          weight: percentToBasisPoints(split.shares[memberId] ?? 0),
        })),
      )
    case 'exact':
      return { ...split.shares }
  }
}

/** Member ids taking part in a split. */
export function splitMemberIds(split: Split): string[] {
  return split.type === 'equal' ? [...new Set(split.memberIds)] : Object.keys(split.shares)
}

export const SPLIT_TYPE_LABELS: Record<Split['type'], string> = {
  equal: 'Equally',
  exact: 'Exact amounts',
  percent: 'Percentages',
}

/** "Equally, 4 people" */
export function describeSplit(split: Split): string {
  const count = splitMemberIds(split).length
  return `${SPLIT_TYPE_LABELS[split.type]}, ${count} ${count === 1 ? 'person' : 'people'}`
}
