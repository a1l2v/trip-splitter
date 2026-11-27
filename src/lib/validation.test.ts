import { describe, expect, it } from 'vitest'
import type { Member } from '../types'
import { emptyFormValues, exactSplitProgress, percentSplitProgress, validateExpenseForm } from './validation'
import type { ExpenseFormValues } from './validation'

const members: Member[] = [
  { id: 'm1', name: 'Aarav' },
  { id: 'm2', name: 'Diya' },
  { id: 'm3', name: 'Kabir' },
]
const TODAY = '2026-03-20'

function valid(overrides: Partial<ExpenseFormValues> = {}): ExpenseFormValues {
  return {
    ...emptyFormValues(members, TODAY),
    description: 'Dinner',
    amount: '100',
    paidBy: 'm1',
    category: 'Food',
    ...overrides,
  }
}

function errorsFor(values: ExpenseFormValues) {
  const result = validateExpenseForm(values, members, TODAY)
  if (result.ok) throw new Error('expected validation to fail')
  return result.errors
}

describe('validateExpenseForm', () => {
  it('turns a valid form into an expense in paise', () => {
    expect(validateExpenseForm(valid({ amount: '1,250.50', description: '  Dinner  ' }), members, TODAY)).toEqual({
      ok: true,
      expense: {
        description: 'Dinner',
        amount: 125_050,
        paidBy: 'm1',
        date: TODAY,
        category: 'Food',
        split: { type: 'equal', memberIds: ['m1', 'm2', 'm3'] },
      },
    })
  })

  it('reports every broken field at once on an empty form', () => {
    const errors = errorsFor({ ...emptyFormValues(members, TODAY), date: '' })
    expect(errors).toEqual({
      description: 'Description is required',
      amount: 'Amount is required',
      paidBy: 'Choose who paid',
      date: 'Date is required',
      category: 'Choose a category',
    })
  })

  it('limits the description to 60 characters', () => {
    expect(validateExpenseForm(valid({ description: 'x'.repeat(60) }), members, TODAY).ok).toBe(true)
    expect(errorsFor(valid({ description: 'x'.repeat(61) })).description).toBe(
      'Description must be at most 60 characters',
    )
    expect(errorsFor(valid({ description: '   ' })).description).toBe('Description is required')
  })

  it('shows the required message for a negative amount', () => {
    expect(errorsFor(valid({ amount: '-50' })).amount).toBe('Amount must be more than ₹0')
  })

  it('rejects amounts over ₹10,00,000 and with more than 2 decimals', () => {
    expect(errorsFor(valid({ amount: '1000000.01' })).amount).toBe('Amount must be at most ₹10,00,000.00')
    expect(validateExpenseForm(valid({ amount: '1000000' }), members, TODAY).ok).toBe(true)
    expect(errorsFor(valid({ amount: '10.999' })).amount).toBe('Use at most 2 decimals')
  })

  it('rejects a date in the future but allows today', () => {
    expect(errorsFor(valid({ date: '2026-03-21' })).date).toBe('Date cannot be in the future')
    expect(validateExpenseForm(valid({ date: TODAY }), members, TODAY).ok).toBe(true)
    expect(errorsFor(valid({ date: '2026-02-30' })).date).toBe('Enter a valid date')
  })

  it('rejects a payer or category that is not in the list', () => {
    expect(errorsFor(valid({ paidBy: 'stranger' })).paidBy).toBe('Choose a member of the trip')
    expect(errorsFor(valid({ category: 'Shopping' })).category).toBe('Choose one of the listed categories')
  })

  describe('equal split', () => {
    it('needs at least one member', () => {
      expect(errorsFor(valid({ equalMemberIds: [] })).split).toBe('Select at least one member')
    })

    it('allows a split that leaves out the payer', () => {
      const result = validateExpenseForm(valid({ paidBy: 'm1', equalMemberIds: ['m2', 'm3'] }), members, TODAY)
      expect(result.ok && result.expense.split).toEqual({ type: 'equal', memberIds: ['m2', 'm3'] })
    })
  })

  describe('exact split', () => {
    const exact = (shares: Record<string, string>, amount = '100') =>
      valid({ splitType: 'exact', amount, exactShares: shares })

    it('saves shares that add up exactly, dropping members with ₹0', () => {
      const result = validateExpenseForm(exact({ m1: '60', m2: '40', m3: '0' }), members, TODAY)
      expect(result.ok && result.expense.split).toEqual({ type: 'exact', shares: { m1: 6000, m2: 4000 } })
    })

    it('says how much is left to assign', () => {
      expect(errorsFor(exact({ m1: '50', m2: '37.50' })).split).toBe('₹12.50 left to assign')
    })

    it('says how much is over', () => {
      expect(errorsFor(exact({ m1: '60', m2: '45' })).split).toBe('₹5.00 over the total')
    })

    it('flags a negative or badly formatted share next to that member', () => {
      const errors = errorsFor(exact({ m1: '-10', m2: '1.234', m3: '100' }))
      expect(errors.shares).toEqual({ m1: 'Must be ₹0 or more', m2: 'Use at most 2 decimals' })
    })
  })

  describe('percent split', () => {
    const percent = (shares: Record<string, string>) => valid({ splitType: 'percent', percentShares: shares })

    it('saves percentages that add up to exactly 100', () => {
      const result = validateExpenseForm(percent({ m1: '33.33', m2: '33.33', m3: '33.34' }), members, TODAY)
      expect(result.ok && result.expense.split).toEqual({
        type: 'percent',
        shares: { m1: 33.33, m2: 33.33, m3: 33.34 },
      })
    })

    it('rejects totals other than 100', () => {
      expect(errorsFor(percent({ m1: '50', m2: '40' })).split).toBe('10% left to assign')
      expect(errorsFor(percent({ m1: '50', m2: '50.5' })).split).toBe('0.5% over 100%')
    })

    it('flags values outside 0–100 or with more than 2 decimals', () => {
      const errors = errorsFor(percent({ m1: '120', m2: '33.333' }))
      expect(errors.shares).toEqual({ m1: 'Must be between 0 and 100', m2: 'Use at most 2 decimals' })
    })
  })
})

describe('split progress (live hint)', () => {
  it('tracks an exact split as the user types', () => {
    const ids = members.map((member) => member.id)
    expect(exactSplitProgress({ amount: '', exactShares: {} }, ids)).toEqual({ status: 'unknown' })
    expect(exactSplitProgress({ amount: '100', exactShares: { m1: '87.5' } }, ids)).toEqual({
      status: 'left',
      message: '₹12.50 left to assign',
    })
    expect(exactSplitProgress({ amount: '100', exactShares: { m1: '100' } }, ids)).toEqual({ status: 'complete' })
  })

  it('tracks a percent split as the user types', () => {
    const ids = members.map((member) => member.id)
    expect(percentSplitProgress({ percentShares: { m1: '60' } }, ids)).toEqual({
      status: 'left',
      message: '40% left to assign',
    })
  })
})
