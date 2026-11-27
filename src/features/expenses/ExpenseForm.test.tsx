import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { addDays, formatDate, formatLongDate, formatMonth, monthOf, todayISO } from '../../lib/date'
import { renderApp } from '../../test/renderApp'

type User = ReturnType<typeof renderApp>['user']

/** A date safely in the past, whatever day the tests run. */
const PAST_DATE = '2026-01-10'

/** Opens a dropdown by its label and clicks an option. */
async function choose(user: User, label: string, option: string) {
  await user.click(screen.getByLabelText(label))
  await user.click(screen.getByRole('option', { name: option }))
}

/** Opens the date picker, goes back to the right month and clicks the day. */
async function pickPastDate(user: User, value: string) {
  await user.click(screen.getByLabelText('Date'))
  const month = formatMonth(monthOf(value))
  for (let step = 0; step < 36 && screen.queryByRole('dialog', { name: month }) === null; step += 1) {
    await user.click(screen.getByRole('button', { name: 'Previous month' }))
  }
  await user.click(screen.getByRole('button', { name: formatLongDate(value) }))
}

async function fillValidBasics(user: User) {
  await user.type(screen.getByLabelText('Description'), 'Sunset cruise')
  await user.type(screen.getByLabelText('Amount (₹)'), '1200.50')
  await choose(user, 'Paid by', 'Kabir')
  await pickPastDate(user, PAST_DATE)
  await choose(user, 'Category', 'Activities')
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

  it('rejects a description over 60 characters', async () => {
    const { user } = renderApp('/expenses/new')
    await fillValidBasics(user)
    await user.clear(screen.getByLabelText('Description'))
    await user.type(screen.getByLabelText('Description'), 'x'.repeat(61))
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(screen.getByText('Description must be at most 60 characters')).toBeInTheDocument()
  })

  it('does not let you pick a date in the future', async () => {
    const { user } = renderApp('/expenses/new')
    await user.click(screen.getByLabelText('Date'))
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled()
    // Tomorrow is only on screen when it falls in the current month.
    const tomorrow = screen.queryByRole('button', { name: formatLongDate(addDays(todayISO(), 1)) })
    if (tomorrow !== null) expect(tomorrow).toBeDisabled()
    expect(screen.getByRole('button', { name: formatLongDate(todayISO()) })).toBeEnabled()
  })

  it('date picker works with the keyboard', async () => {
    const { user } = renderApp('/expenses/new')
    const trigger = screen.getByLabelText('Date')
    await user.click(trigger)
    // Focus starts on the chosen day (today); Left then Enter picks yesterday.
    expect(screen.getByRole('button', { name: formatLongDate(todayISO()) })).toHaveFocus()
    await user.keyboard('{ArrowLeft}{Enter}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveTextContent(formatDate(addDays(todayISO(), -1)))
    expect(trigger).toHaveFocus()

    // Escape closes without changing the date.
    await user.click(trigger)
    await user.keyboard('{ArrowLeft}{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveTextContent(formatDate(addDays(todayISO(), -1)))
  })

  it('dropdowns work with the keyboard', async () => {
    const { user } = renderApp('/expenses/new')
    const paidBy = screen.getByRole('combobox', { name: 'Paid by' })
    paidBy.focus()
    await user.keyboard('{ArrowDown}')
    expect(paidBy).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('option', { name: 'Aarav' })).toHaveAttribute('id', paidBy.getAttribute('aria-activedescendant'))
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    expect(paidBy).toHaveTextContent('Kabir')
    expect(paidBy).toHaveAttribute('aria-expanded', 'false')
    // Opening again starts on the chosen option.
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('option', { name: 'Kabir' })).toHaveAttribute('id', paidBy.getAttribute('aria-activedescendant'))
    expect(screen.getByRole('option', { name: 'Kabir' })).toHaveAttribute('aria-selected', 'true')
    await user.keyboard('{Escape}')

    // Typing a letter jumps to the option that starts with it.
    const category = screen.getByRole('combobox', { name: 'Category' })
    category.focus()
    await user.keyboard('s{Enter}')
    expect(category).toHaveTextContent('Stay')

    // Escape closes without choosing.
    await user.keyboard('{ArrowDown}{ArrowDown}{Escape}')
    expect(category).toHaveTextContent('Stay')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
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
    expect(screen.getByRole('status')).toHaveTextContent('"Sunset cruise" was added.')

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
    expect(screen.getByLabelText('Date')).toHaveTextContent(formatDate(todayISO()))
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
