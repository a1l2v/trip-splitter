import type { Member } from '../types'
import { basisPointsToPercent, parseAmount, parsePercent, parseShareAmount } from './money'
import { computeShares } from './split'
import type { ExpenseFormValues } from './validation'

export interface PreviewShare {
  member: Member
  /** Paise, or null while this share can't be worked out yet. */
  share: number | null
}

export interface SplitPreview {
  /** The expense amount in paise, or null while the amount field isn't a valid amount. */
  amount: number | null
  /** The members in the split, in trip order, with their share so far. */
  shares: PreviewShare[]
}

/**
 * Each person's share while the form is still being filled in, for the live
 * preview beside it. Works with partial input: whatever can be worked out is.
 */
export function previewSplit(
  values: Pick<ExpenseFormValues, 'amount' | 'splitType' | 'equalMemberIds' | 'exactShares' | 'percentShares'>,
  members: readonly Member[],
): SplitPreview {
  const parsedAmount = parseAmount(values.amount)
  const amount = parsedAmount.ok ? parsedAmount.value : null
  const tripOrder = members.map((member) => member.id)

  switch (values.splitType) {
    case 'equal': {
      const inSplit = members.filter((member) => values.equalMemberIds.includes(member.id))
      const shares =
        amount === null || inSplit.length === 0
          ? null
          : computeShares({ amount, split: { type: 'equal', memberIds: inSplit.map((m) => m.id) } }, tripOrder)
      return { amount, shares: inSplit.map((member) => ({ member, share: shares?.[member.id] ?? null })) }
    }

    case 'exact':
      return {
        amount,
        shares: members.map((member) => {
          const parsed = parseShareAmount(values.exactShares[member.id] ?? '')
          return { member, share: parsed.ok ? parsed.value : null }
        }),
      }

    case 'percent': {
      const percents = members.map((member) => ({
        member,
        parsed: parsePercent(values.percentShares[member.id] ?? ''),
      }))
      const total = percents.reduce((sum, { parsed }) => sum + (parsed.ok ? parsed.value : 0), 0)
      const allParsed = percents.every(({ parsed }) => parsed.ok)
      // At exactly 100%, use the real rounding so the preview matches what is saved.
      const exact =
        amount !== null && allParsed && total === 10_000
          ? computeShares(
              {
                amount,
                split: {
                  type: 'percent',
                  shares: Object.fromEntries(
                    percents.flatMap(({ member, parsed }) =>
                      parsed.ok && parsed.value > 0 ? [[member.id, basisPointsToPercent(parsed.value)]] : [],
                    ),
                  ),
                },
              },
              tripOrder,
            )
          : null
      return {
        amount,
        shares: percents.map(({ member, parsed }) => {
          if (!parsed.ok || amount === null) return { member, share: null }
          return { member, share: exact?.[member.id] ?? Math.round((amount * parsed.value) / 10_000) }
        }),
      }
    }
  }
}
