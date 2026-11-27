import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { todayISO } from '../../lib/date'
import { renderApp } from '../../test/renderApp'

/** A date safely in the past, whatever day the tests run. */
const PAST_DATE = '2026-01-10'

async function fillValidBasics(user: ReturnType<typeof renderApp>['user']) {
  await user.type(screen.getByLabelText('Description'), 'Sunset cruise')
  await user.type(screen.getByLabelText('Amount (₹)'), '1200.50')
  await user.selectOptions(screen.getByLabelText('Paid by'), 'Kabir')
  await user.clear(screen.getByLabelText('Date'))
  await user.type(screen.getByLabelText('Date'), PAST_DATE)
  await user.selectOptions(screen.getByLabelText('Category'), 'Activities')
}

describe('Add expense form', () => {
  it('shows an error next to every invalid field and saves nothing', async () => {
    const { user, store } = renderApp('/expenses/new')

    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(screen.getByLabelText('Description')).toHaveAccessibleDescription(/Description is required/)
    expect(screen.getByLabelText('Amount (₹)')).toHaveAccessibleDescription('Amount is required')
    expect(screen.getByLabelText('Paid by')).toHaveAccessibleDescription('Choose who paid')
    expect(screen.getByLabelText('Category')).toHaveAccessibleDescription('Choose a category')
    // Still on the form, nothing added.
    expect(screen.getByRole('heading', { name: 'Add expense' })).toBeInTheDocument()
    expect(store.getState().trip.expenses).toHaveLength(6)
    // Focus jumps to the first problem.
    expect(screen.getByLabelText('Description')).toHaveFocus()
  })

  it('shows "Amount must be more than ₹0" for a negative amount', async () => {
    const { user } = renderApp('/expenses/new')
    await user.type(screen.getByLabelText('Amount (₹)'), '-250')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByLabelText('Amount (₹)')).toHaveAccessibleDescription('Amount must be more than ₹0')
  })

  it('rejects a description over 60 characters and a future date', async () => {
    const { user } = renderApp('/expenses/new')
    await fillValidBasics(user)
    await user.clear(screen.getByLabelText('Description'))
    await user.type(screen.getByLabelText('Description'), 'x'.repeat(61))
    await user.clear(screen.getByLabelText('Date'))
    await user.type(screen.getByLabelText('Date'), '2999-01-01')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(screen.getByText('Description must be at most 60 characters')).toBeInTheDocument()
    expect(screen.getByLabelText('Date')).toHaveAccessibleDescription('Date cannot be in the future')
  })

  it('needs at least one member for an equal split', async () => {
    const { user, store } = renderApp('/expenses/new')
    await fillValidBasics(user)
    for (const name of ['Aarav', 'Diya', 'Kabir', 'Meera', 'Rohan']) {
      await user.click(screen.getByRole('checkbox', { name: new RegExp(name) }))
    }
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('Select at least one member')).toBeInTheDocument()
    expect(store.getState().trip.expenses).toHaveLength(6)
  })

  it('shows how much is left to assign for exact amounts', async () => {
    const { user, store } = renderApp('/expenses/new')
    await fillValidBasics(user)
    await user.clear(screen.getByLabelText('Amount (₹)'))
    await user.type(screen.getByLabelText('Amount (₹)'), '100')
    await user.click(screen.getByRole('radio', { name: 'Exact amounts' }))
    await user.type(screen.getByLabelText('Aarav'), '50')
    await user.type(screen.getByLabelText('Diya'), '37.50')

    // Live hint while typing, then an error on Save.
    expect(screen.getByText('₹12.50 left to assign')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByLabelText('Aarav')).toHaveAccessibleDescription('₹12.50 left to assign')
    expect(store.getState().trip.expenses).toHaveLength(6)

    // Fixing the shares clears the error and Save works.
    await user.type(screen.getByLabelText('Kabir'), '12.50')
    expect(screen.queryByText('₹12.50 left to assign')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(store.getState().trip.expenses.at(-1)?.split).toEqual({
      type: 'exact',
      shares: { m1: 5000, m2: 3750, m3: 1250 },
    })
  })

  it('rejects percentages that do not add up to 100', async () => {
    const { user } = renderApp('/expenses/new')
    await fillValidBasics(user)
    await user.click(screen.getByRole('radio', { name: 'Percentages' }))
    await user.type(screen.getByLabelText('Aarav'), '60')
    await user.type(screen.getByLabelText('Diya'), '30.5')
    await user.type(screen.getByLabelText('Kabir'), '120')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(screen.getByLabelText('Kabir')).toHaveAccessibleDescription('Must be between 0 and 100')
    await user.clear(screen.getByLabelText('Kabir'))
    expect(screen.getByText('9.5% left to assign')).toBeInTheDocument()
  })

  it('saves a valid expense, returns to Expenses and says it was added', async () => {
    const { user, store } = renderApp('/expenses/new')
    await fillValidBasics(user)
    // Payer doesn't have to be in the split: untick Kabir.
    await user.click(screen.getByRole('checkbox', { name: /Kabir/ }))
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(screen.getByRole('heading', { name: 'Expenses', level: 1 })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('“Sunset cruise” was added.')

    const saved = store.getState().trip.expenses
    expect(saved).toHaveLength(7)
    expect(saved.at(-1)).toMatchObject({
      description: 'Sunset cruise',
      amount: 120_050,
      paidBy: 'm3',
      date: PAST_DATE,
      category: 'Activities',
      split: { type: 'equal', memberIds: ['m1', 'm2', 'm4', 'm5'] },
    })

    const row = screen.getByRole('cell', { name: 'Sunset cruise' }).closest('tr')
    expect(row).not.toBeNull()
    if (row !== null) {
      expect(within(row).getByText('₹1,200.50')).toBeInTheDocument()
      expect(within(row).getByText('Equally, 4 people')).toBeInTheDocument()
    }
  })

  it('defaults the date to today', () => {
    renderApp('/expenses/new')
    expect(screen.getByLabelText('Date')).toHaveValue(todayISO())
  })

  it('Cancel goes back to Expenses without saving', async () => {
    const { user, store } = renderApp('/expenses/new')
    await user.type(screen.getByLabelText('Description'), 'Never saved')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByRole('heading', { name: 'Expenses', level: 1 })).toBeInTheDocument()
    expect(store.getState().trip.expenses).toHaveLength(6)
    expect(screen.queryByText('Never saved')).not.toBeInTheDocument()
  })
})
