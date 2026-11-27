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

/** Expense rows only: the header row and the day headings have no plain cells. */
function expenseRows() {
  return screen.getAllByRole('row').filter((row) => within(row).queryAllByRole('cell').length > 0)
}

function descriptionsInTable() {
  return expenseRows().map((row) => within(row).getAllByRole('cell')[0]?.textContent)
}

/** The day headings, in order, as they read. */
function dayHeadings() {
  return screen.getAllByRole('columnheader').filter((header) => header.getAttribute('scope') === 'colgroup')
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

  it('suggests the fewest payments to settle up', () => {
    renderApp('/')
    const settle = screen.getByRole('region', { name: 'Settle up' })
    expect(
      within(settle)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual([
      'MMeerapaysAAarav₹8,112.50',
      'RRohanpaysAAarav₹7,300.00',
      'DDiyapaysAAarav₹3,141.70',
      'DDiyapaysKKabir₹554.08',
    ])
  })

  it('shows "settled up" for someone with a zero balance', () => {
    renderApp('/', { members: sampleData.members, expenses: [] })
    expect(balanceFor('Aarav')).toHaveTextContent('settled up')
  })

  it('lists expenses newest date first, grouped by day, with all the columns', () => {
    renderApp('/')
    const headers = screen
      .getAllByRole('columnheader')
      .filter((header) => header.getAttribute('scope') === 'col')
      .map((header) => header.textContent)
    expect(headers).toEqual(['Description', 'Category', 'Paid by', 'Amount', 'Split', 'Actions'])
    // One heading per day, with that day's total.
    expect(dayHeadings().map((heading) => heading.textContent)).toEqual([
      'Sun, 15 Mar 2026, total ₹1,499.99',
      'Sat, 14 Mar 2026, total ₹1,000.00',
      'Fri, 13 Mar 2026, total ₹12,500.00',
      'Thu, 12 Mar 2026, total ₹27,250.00',
    ])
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

describe('Expense details', () => {
  function shareFor(details: HTMLElement, name: string) {
    const row = within(details)
      .getAllByRole('listitem')
      .find((item) => within(item).queryByText(name) !== null)
    if (row === undefined) throw new Error(`No share row for ${name}`)
    return row
  }

  it('opens from the description and shows who paid and every share', async () => {
    const { user } = renderApp('/')
    await user.click(screen.getByRole('button', { name: 'Scooter rental, show details' }))

    const details = screen.getByRole('dialog', { name: 'Scooter rental' })
    expect(details).toHaveTextContent('13 March 2026')
    expect(details).toHaveTextContent('₹2,000.00')
    expect(details).toHaveTextContent('Paid by RRohan')
    expect(details).toHaveTextContent('Rohan gets back ₹1,000.00 from the others.')
    expect(details).toHaveTextContent('Percentages, 3 people')
    expect(shareFor(details, 'Rohan')).toHaveTextContent('₹1,000.0050%')
    expect(shareFor(details, 'Aarav')).toHaveTextContent('Owes Rohan₹500.0025%')
    expect(shareFor(details, 'Diya')).toHaveTextContent('Owes Rohan₹500.0025%')
    expect(within(details).getAllByRole('listitem')).toHaveLength(3)

    await user.click(within(details).getByRole('button', { name: 'Done' }))
    expect(screen.queryByRole('dialog', { name: 'Scooter rental' })).not.toBeInTheDocument()
  })

  it('opens when the row is clicked, and explains equal parts', async () => {
    const { user } = renderApp('/')
    const row = screen.getByRole('cell', { name: '₹24,000.00' }).closest('tr')
    if (row === null) throw new Error('row not found')
    await user.click(within(row).getByText('Stay'))

    const details = screen.getByRole('dialog', { name: 'Villa booking' })
    expect(shareFor(details, 'Meera')).toHaveTextContent('Owes Aarav₹4,800.001 of 5 equal parts')
    expect(details).toHaveTextContent('Aarav gets back ₹19,200.00 from the others.')
  })

  it('closes when you click outside the panel', async () => {
    const { user } = renderApp('/')
    await user.click(screen.getByRole('button', { name: 'Groceries, show details' }))
    // The backdrop belongs to the <dialog> element itself; its content sits inside.
    await user.click(screen.getByRole('dialog', { name: 'Groceries' }))
    expect(screen.queryByRole('dialog', { name: 'Groceries' })).not.toBeInTheDocument()
  })

  it('can delete the expense, after the usual confirmation', async () => {
    const { user, store } = renderApp('/')
    await user.click(screen.getByRole('button', { name: 'Villa booking, show details' }))
    await user.click(
      within(screen.getByRole('dialog', { name: 'Villa booking' })).getByRole('button', { name: 'Delete' }),
    )

    const confirm = screen.getByRole('dialog', { name: 'Delete this expense?' })
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }))
    expect(store.getState().trip.expenses).toHaveLength(5)
    expect(screen.queryByRole('dialog', { name: 'Villa booking' })).not.toBeInTheDocument()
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
