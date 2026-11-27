import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { sampleData } from '../data/sampleData'
import { renderApp } from '../test/renderApp'

function balanceFor(name: string) {
  const balances = screen.getByRole('region', { name: 'Balances' })
  const card = within(balances).getByText(name).closest('li')
  if (card === null) throw new Error(`No balance card for ${name}`)
  return card
}

function descriptionsInTable() {
  return screen
    .getAllByRole('row')
    .slice(1) // header row
    .map((row) => within(row).getAllByRole('cell')[1]?.textContent)
}

describe('Expenses page', () => {
  it('shows each member’s balance in the brief’s wording', () => {
    renderApp('/')
    expect(balanceFor('Aarav')).toHaveTextContent('gets back ₹18,554.20')
    expect(balanceFor('Diya')).toHaveTextContent('owes ₹3,695.78')
    expect(balanceFor('Kabir')).toHaveTextContent('gets back ₹554.08')
    expect(balanceFor('Meera')).toHaveTextContent('owes ₹8,112.50')
    expect(balanceFor('Rohan')).toHaveTextContent('owes ₹7,300.00')
  })

  it('shows "settled up" for someone with a zero balance', () => {
    renderApp('/', { members: sampleData.members, expenses: [] })
    expect(balanceFor('Aarav')).toHaveTextContent('settled up')
  })

  it('lists expenses newest date first with all the columns', () => {
    renderApp('/')
    const headers = screen.getAllByRole('columnheader').map((header) => header.textContent)
    expect(headers).toEqual(['Date', 'Description', 'Category', 'Paid by', 'Amount', 'Split', 'Actions'])
    expect(descriptionsInTable()).toEqual([
      'Airport cab',
      'Groceries',
      'Scooter rental', // same date as Scuba diving; the one added later comes first
      'Scuba diving',
      'Beach shack dinner',
      'Villa booking',
    ])

    const villa = screen.getByRole('cell', { name: 'Villa booking' }).closest('tr')
    if (villa === null) throw new Error('row not found')
    expect(villa).toHaveTextContent('12 Mar 2026')
    expect(villa).toHaveTextContent('Stay')
    expect(villa).toHaveTextContent('Aarav')
    expect(villa).toHaveTextContent('₹24,000.00')
    expect(villa).toHaveTextContent('Equally, 5 people')
  })

  it('filters by category and totals only what is shown', async () => {
    const { user } = renderApp('/')
    expect(screen.getByTestId('shown-total')).toHaveTextContent('₹42,249.99')

    await user.click(screen.getByLabelText('Category'))
    // Each option shows how many expenses it has, without that count in its name.
    expect(screen.getByRole('option', { name: 'Food' })).toHaveTextContent('Food2')
    expect(screen.getByRole('option', { name: 'All categories' })).toHaveTextContent('6')
    await user.click(screen.getByRole('option', { name: 'Food' }))
    expect(screen.getByLabelText('Category')).toHaveTextContent('Food')
    expect(descriptionsInTable()).toEqual(['Groceries', 'Beach shack dinner'])
    expect(screen.getByTestId('shown-total')).toHaveTextContent('₹4,250.00')
  })

  it('shows an empty state for a category with no expenses', async () => {
    const { user } = renderApp('/')
    await user.click(screen.getByLabelText('Category'))
    await user.click(screen.getByRole('option', { name: 'Other' }))
    expect(screen.getByText('No Other expenses')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Show all categories' }))
    expect(screen.getByRole('table')).toBeInTheDocument()
  })

  it('shows an empty state when there are no expenses at all', () => {
    renderApp('/', { members: sampleData.members, expenses: [] })
    expect(screen.getByText('No expenses yet')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('deletes an expense only after confirming, and balances update straight away', async () => {
    const { user, store } = renderApp('/')

    await user.click(screen.getByRole('button', { name: 'Delete Villa booking' }))
    const dialog = screen.getByRole('dialog', { name: 'Delete this expense?' })
    expect(dialog).toHaveTextContent('Villa booking')

    // Cancel keeps it.
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(store.getState().trip.expenses).toHaveLength(6)
    expect(screen.getByRole('cell', { name: 'Villa booking' })).toBeInTheDocument()

    // Confirm removes it.
    await user.click(screen.getByRole('button', { name: 'Delete Villa booking' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }))
    expect(store.getState().trip.expenses).toHaveLength(5)
    expect(screen.queryByRole('cell', { name: 'Villa booking' })).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('"Villa booking" was deleted.')
    // The deleted row's button is gone, so focus moves to the list heading.
    expect(screen.getByRole('heading', { name: 'All expenses' })).toHaveFocus()
    // Aarav no longer gets back the villa money: 18,554.20 - 24,000 + 4,800.
    expect(balanceFor('Aarav')).toHaveTextContent('owes ₹645.80')
  })
})

describe('Navigation', () => {
  it('marks the current page in the navbar', async () => {
    const { user } = renderApp('/')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('link', { name: 'Expenses' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Add expense' })).not.toHaveAttribute('aria-current')

    await user.click(within(nav).getByRole('link', { name: 'Add expense' }))
    expect(within(nav).getByRole('link', { name: 'Add expense' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Expenses' })).not.toHaveAttribute('aria-current')
  })

  it('switches between light and dark theme and remembers the choice', async () => {
    const { user } = renderApp('/')
    // The test system theme is light.
    expect(document.documentElement).toHaveAttribute('data-theme', 'light')

    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }))
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(localStorage.getItem('trip-splitter:theme')).toBe('dark')

    await user.click(screen.getByRole('button', { name: 'Switch to light theme' }))
    expect(document.documentElement).toHaveAttribute('data-theme', 'light')
    expect(localStorage.getItem('trip-splitter:theme')).toBe('light')
  })

  it('starts in the saved theme', () => {
    localStorage.setItem('trip-splitter:theme', 'dark')
    renderApp('/')
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument()
  })

  it('shows "Page not found" for an unknown URL with a link back', async () => {
    const { user } = renderApp('/nope/not-here')
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Back to Expenses' }))
    expect(screen.getByRole('heading', { name: 'Expenses', level: 1 })).toBeInTheDocument()
  })
})
