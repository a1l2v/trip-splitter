import { describe, expect, it } from 'vitest'
import { sampleData } from '../data/sampleData'
import type { Expense, Member } from '../types'
import { computeBalances, describeBalance } from './balances'

const members: Member[] = [
  { id: 'a', name: 'A' },
  { id: 'b', name: 'B' },
  { id: 'c', name: 'C' },
]

function expense(overrides: Partial<Expense>): Expense {
  return {
    id: 'x',
    description: 'Test',
    amount: 10_000,
    paidBy: 'a',
    date: '2026-03-12',
    category: 'Food',
    split: { type: 'equal', memberIds: ['a', 'b', 'c'] },
    ...overrides,
  }
}

const balanceOf = (balances: ReturnType<typeof computeBalances>) =>
  Object.fromEntries(balances.map((entry) => [entry.member.id, entry.balance]))

describe('computeBalances', () => {
  it('is paid minus share: ₹100 paid by A, split equally between 3', () => {
    const balances = balanceOf(computeBalances(members, [expense({})]))
    // A paid 10000 and owes 3334 (first in the trip gets the extra paisa).
    expect(balances).toEqual({ a: 6666, b: -3333, c: -3333 })
  })

  it('lets the payer stay out of the split (groceries for the others)', () => {
    const balances = balanceOf(
      computeBalances(members, [expense({ paidBy: 'a', amount: 1000, split: { type: 'equal', memberIds: ['b', 'c'] } })]),
    )
    expect(balances).toEqual({ a: 1000, b: -500, c: -500 })
  })

  it('shows everyone settled up when there are no expenses', () => {
    expect(balanceOf(computeBalances(members, []))).toEqual({ a: 0, b: 0, c: 0 })
  })

  it('works out the sample trip', () => {
    const balances = balanceOf(computeBalances(sampleData.members, sampleData.expenses))
    expect(balances).toEqual({
      m1: 1_855_420, // Aarav gets back ₹18,554.20
      m2: -369_578, // Diya owes ₹3,695.78
      m3: 55_408, // Kabir gets back ₹554.08
      m4: -811_250, // Meera owes ₹8,112.50
      m5: -730_000, // Rohan owes ₹7,300.00
    })
  })

  it('always adds up to exactly ₹0', () => {
    const total = (expenses: Expense[]) =>
      computeBalances(members, expenses).reduce((sum, entry) => sum + entry.balance, 0)

    expect(computeBalances(sampleData.members, sampleData.expenses).reduce((s, e) => s + e.balance, 0)).toBe(0)
    expect(
      total([
        expense({ id: '1', amount: 10_001 }),
        expense({ id: '2', amount: 777, paidBy: 'b', split: { type: 'percent', shares: { a: 33.33, b: 33.33, c: 33.34 } } }),
        expense({ id: '3', amount: 500, paidBy: 'c', split: { type: 'exact', shares: { a: 200, b: 300 } } }),
      ]),
    ).toBe(0)
  })
})

describe('describeBalance', () => {
  it('uses the wording from the brief', () => {
    expect(describeBalance(1_855_420)).toBe('gets back ₹18,554.20')
    expect(describeBalance(-369_578)).toBe('owes ₹3,695.78')
    expect(describeBalance(0)).toBe('settled up')
  })
})
