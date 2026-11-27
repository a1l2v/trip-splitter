import { describe, expect, it } from 'vitest'
import type { Member } from '../types'
import { previewSplit } from './preview'
import { emptyFormValues } from './validation'
import type { ExpenseFormValues } from './validation'

const members: Member[] = [
  { id: 'a', name: 'Asha' },
  { id: 'b', name: 'Ben' },
  { id: 'c', name: 'Chen' },
]

function shares(preview: ReturnType<typeof previewSplit>) {
  return Object.fromEntries(preview.shares.map(({ member, share }) => [member.name, share]))
}

describe('previewSplit', () => {
  const blank = emptyFormValues(members, '2026-03-12')

  it('splits equally, with the extra paisa going in trip order', () => {
    const preview = previewSplit({ ...blank, amount: '100' }, members)
    expect(preview.amount).toBe(10_000)
    expect(shares(preview)).toEqual({ Asha: 3334, Ben: 3333, Chen: 3333 })
  })

  it('shows no shares until the amount is a real amount', () => {
    expect(shares(previewSplit({ ...blank, amount: 'abc' }, members))).toEqual({ Asha: null, Ben: null, Chen: null })
  })

  it('shows exact shares as they are typed, even before they add up', () => {
    const values: ExpenseFormValues = { ...blank, amount: '100', splitType: 'exact', exactShares: { a: '40', b: 'x' } }
    expect(shares(previewSplit(values, members))).toEqual({ Asha: 4000, Ben: null, Chen: 0 })
  })

  it('turns percentages into rupees, rounding exactly once they reach 100%', () => {
    const partial: ExpenseFormValues = { ...blank, amount: '100', splitType: 'percent', percentShares: { a: '50' } }
    expect(shares(previewSplit(partial, members))).toEqual({ Asha: 5000, Ben: 0, Chen: 0 })

    const full = { ...partial, percentShares: { a: '33.33', b: '33.33', c: '33.34' } }
    expect(shares(previewSplit(full, members))).toEqual({ Asha: 3333, Ben: 3333, Chen: 3334 })
  })
})
