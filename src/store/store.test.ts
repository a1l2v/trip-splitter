import { describe, expect, it } from 'vitest'
import { sampleData } from '../data/sampleData'
import { loadTripData, STORAGE_KEY } from '../lib/storage'
import { selectBalances, selectExpensesNewestFirst } from './selectors'
import { makeStore, persistTrip } from './store'
import { expenseAdded, expenseDeleted } from './tripSlice'
import type { ExpenseDraft } from '../types'

const draft: ExpenseDraft = {
  description: 'Snacks',
  amount: 300,
  paidBy: 'm2',
  date: '2026-03-16',
  category: 'Food',
  split: { type: 'equal', memberIds: ['m1', 'm2', 'm3'] },
}

describe('trip store', () => {
  it('adds an expense with a new id', () => {
    const store = makeStore({ trip: sampleData })
    store.dispatch(expenseAdded(draft))
    const expenses = store.getState().trip.expenses
    expect(expenses).toHaveLength(7)
    const added = expenses.at(-1)
    expect(added).toMatchObject(draft)
    expect(added?.id).toEqual(expect.any(String))
    expect(sampleData.expenses.map((expense) => expense.id)).not.toContain(added?.id)
  })

  it('deletes an expense and the balances update', () => {
    const store = makeStore({ trip: sampleData })
    store.dispatch(expenseDeleted('e1'))
    expect(store.getState().trip.expenses.map((expense) => expense.id)).not.toContain('e1')
    const aarav = selectBalances(store.getState()).find((entry) => entry.member.id === 'm1')
    // Without the ₹24,000 villa Aarav paid for (his own share was ₹4,800).
    expect(aarav?.balance).toBe(1_855_420 - 2_400_000 + 480_000)
  })

  it('lists expenses newest date first', () => {
    const store = makeStore({ trip: sampleData })
    const dates = selectExpensesNewestFirst(store.getState()).map((expense) => expense.date)
    expect(dates).toEqual([...dates].sort().reverse())
    expect(dates[0]).toBe('2026-03-15')
  })

  it('saves to storage on every change, so a reload keeps it', () => {
    const saved = new Map<string, string>()
    const storage = {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => {
        saved.set(key, value)
      },
    }
    const store = makeStore({ trip: sampleData })
    persistTrip(store, storage)

    store.dispatch(expenseDeleted('e2'))
    expect(saved.has(STORAGE_KEY)).toBe(true)

    // "Reload": a new store built from what was saved.
    const reloaded = makeStore({ trip: loadTripData(storage, sampleData) })
    expect(reloaded.getState().trip.expenses.map((expense) => expense.id)).toEqual(['e1', 'e3', 'e4', 'e5', 'e6'])
  })
})
