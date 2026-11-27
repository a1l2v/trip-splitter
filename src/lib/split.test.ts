import { describe, expect, it } from 'vitest'
import { allocate, computeShares, describeSplit } from './split'

const TRIP = ['m1', 'm2', 'm3', 'm4', 'm5']

const sum = (shares: Record<string, number>) => Object.values(shares).reduce((a, b) => a + b, 0)

describe('computeShares – equal', () => {
  it('splits ₹100 between 3 as ₹33.34 + ₹33.33 + ₹33.33', () => {
    const shares = computeShares({ amount: 10_000, split: { type: 'equal', memberIds: ['m1', 'm2', 'm3'] } }, TRIP)
    expect(shares).toEqual({ m1: 3334, m2: 3333, m3: 3333 })
    expect(sum(shares)).toBe(10_000)
  })

  it('gives the extra paisa to whoever comes first in the trip, not in the split', () => {
    const shares = computeShares({ amount: 10_000, split: { type: 'equal', memberIds: ['m3', 'm1', 'm2'] } }, TRIP)
    expect(shares).toEqual({ m1: 3334, m2: 3333, m3: 3333 })
  })

  it('hands out several extra paise one each, in trip order', () => {
    // 1001 paise / 3 = 333 r 2 -> m2 and m4 get one extra each.
    const shares = computeShares({ amount: 1001, split: { type: 'equal', memberIds: ['m4', 'm2', 'm5'] } }, TRIP)
    expect(shares).toEqual({ m2: 334, m4: 334, m5: 333 })
  })

  it('splits evenly when it divides exactly', () => {
    const shares = computeShares({ amount: 2_400_000, split: { type: 'equal', memberIds: TRIP } }, TRIP)
    expect(Object.values(shares)).toEqual([480_000, 480_000, 480_000, 480_000, 480_000])
  })

  it('ignores duplicate member ids', () => {
    const shares = computeShares({ amount: 100, split: { type: 'equal', memberIds: ['m1', 'm1', 'm2'] } }, TRIP)
    expect(shares).toEqual({ m1: 50, m2: 50 })
  })

  it('never loses or invents a paisa, for many amounts and group sizes', () => {
    for (let amount = 1; amount <= 2000; amount += 7) {
      for (let size = 1; size <= 5; size++) {
        const shares = computeShares({ amount, split: { type: 'equal', memberIds: TRIP.slice(0, size) } }, TRIP)
        expect(sum(shares)).toBe(amount)
        const values = Object.values(shares)
        expect(Math.max(...values) - Math.min(...values)).toBeLessThanOrEqual(1)
      }
    }
  })
})

describe('computeShares – percent', () => {
  it('splits the sample airport cab (₹1,499.99 at 33.33/33.33/33.34) without losing a paisa', () => {
    const shares = computeShares(
      { amount: 149_999, split: { type: 'percent', shares: { m1: 33.33, m2: 33.33, m3: 33.34 } } },
      TRIP,
    )
    // Exact values are 49994.67, 49994.67 and 50009.67: the two leftover paise go
    // to the largest remainders (m1, m2).
    expect(shares).toEqual({ m1: 49_995, m2: 49_995, m3: 50_009 })
    expect(sum(shares)).toBe(149_999)
  })

  it('splits exactly when percentages divide cleanly', () => {
    const shares = computeShares({ amount: 200_000, split: { type: 'percent', shares: { m5: 50, m1: 25, m2: 25 } } }, TRIP)
    expect(shares).toEqual({ m1: 50_000, m2: 50_000, m5: 100_000 })
  })

  it('never loses or invents a paisa', () => {
    for (let amount = 1; amount <= 5000; amount += 13) {
      const shares = computeShares(
        { amount, split: { type: 'percent', shares: { m1: 12.5, m2: 33.33, m3: 54.17 } } },
        TRIP,
      )
      expect(sum(shares)).toBe(amount)
    }
  })
})

describe('computeShares – exact', () => {
  it('uses the shares as given', () => {
    const shares = computeShares(
      { amount: 1_050_000, split: { type: 'exact', shares: { m3: 350_000, m4: 350_000, m5: 350_000 } } },
      TRIP,
    )
    expect(shares).toEqual({ m3: 350_000, m4: 350_000, m5: 350_000 })
  })
})

describe('allocate', () => {
  it('returns nothing when there is nobody to split between', () => {
    expect(allocate(100, [])).toEqual({})
  })
})

describe('describeSplit', () => {
  it('names the split type and counts people', () => {
    expect(describeSplit({ type: 'equal', memberIds: ['m1', 'm2', 'm3', 'm4'] })).toBe('Equally, 4 people')
    expect(describeSplit({ type: 'exact', shares: { m1: 100 } })).toBe('Exact amounts, 1 person')
    expect(describeSplit({ type: 'percent', shares: { m1: 50, m2: 50 } })).toBe('Percentages, 2 people')
  })
})
