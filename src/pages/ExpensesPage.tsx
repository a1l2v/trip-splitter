import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { BalanceList } from '../features/expenses/BalanceList'
import { ExpenseTable } from '../features/expenses/ExpenseTable'
import { FlashMessage } from '../features/expenses/FlashMessage'
import { readFlash } from '../features/expenses/flash'
import { formatPaise } from '../lib/money'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectBalances, selectExpensesNewestFirst, selectMemberNames } from '../store/selectors'
import { expenseDeleted } from '../store/tripSlice'
import { CATEGORIES, isCategory } from '../types'
import type { Category, Expense } from '../types'
import styles from './ExpensesPage.module.css'

type CategoryFilter = Category | 'All'

export function ExpensesPage() {
  const dispatch = useAppDispatch()
  const expenses = useAppSelector(selectExpensesNewestFirst)
  const balances = useAppSelector(selectBalances)
  const memberNames = useAppSelector(selectMemberNames)

  // UI-only state lives in the component, not in Redux.
  const [category, setCategory] = useState<CategoryFilter>('All')
  const [pendingDelete, setPendingDelete] = useState<Expense | null>(null)

  const location = useLocation()
  const navigate = useNavigate()
  const [flash, setFlash] = useState(() => readFlash(location.state))
  const listHeadingRef = useRef<HTMLHeadingElement>(null)
  const focusListAfterDelete = useRef(false)

  // After a delete the row's button is gone, so move focus to the list heading.
  // This runs after ConfirmDialog's own effect has closed the modal; focusing
  // earlier fails because everything outside an open modal is inert.
  useEffect(() => {
    if (pendingDelete === null && focusListAfterDelete.current) {
      focusListAfterDelete.current = false
      listHeadingRef.current?.focus()
    }
  }, [pendingDelete])

  // Clear the message from history so a reload or Back doesn't show it again.
  useEffect(() => {
    if (readFlash(location.state) !== null) {
      void navigate(location.pathname, { replace: true, state: null })
    }
  }, [location, navigate])

  const shown = category === 'All' ? expenses : expenses.filter((expense) => expense.category === category)
  const shownTotal = shown.reduce((sum, expense) => sum + expense.amount, 0)

  function confirmDelete() {
    if (pendingDelete === null) return
    dispatch(expenseDeleted(pendingDelete.id))
    focusListAfterDelete.current = true
    setPendingDelete(null)
  }

  return (
    <div className={styles.page}>
      <title>Expenses · Trip Splitter</title>
      <div className={styles.pageHeader}>
        <h1>Expenses</h1>
        <Link to="/expenses/new" className="btn btn-primary">
          Add expense
        </Link>
      </div>

      {flash !== null && (
        <FlashMessage
          message={flash}
          onDismiss={() => {
            setFlash(null)
          }}
        />
      )}

      <section aria-labelledby="balances-heading" className={styles.section}>
        <h2 id="balances-heading">Balances</h2>
        <BalanceList balances={balances} />
      </section>

      <section aria-labelledby="expenses-heading" className={styles.section}>
        <div className={styles.listHeader}>
          <h2 id="expenses-heading" ref={listHeadingRef} tabIndex={-1}>
            All expenses
          </h2>
          {expenses.length > 0 && (
            <div className={styles.filterRow}>
              <label htmlFor="category-filter">Category</label>
              <select
                id="category-filter"
                value={category}
                onChange={(event) => {
                  const value = event.target.value
                  setCategory(isCategory(value) ? value : 'All')
                }}
              >
                <option value="All">All categories</option>
                {CATEGORIES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {expenses.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>No expenses yet</p>
            <p>Add the first thing someone paid for on the trip.</p>
            <Link to="/expenses/new" className="btn btn-primary">
              Add expense
            </Link>
          </div>
        ) : shown.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>No {category} expenses</p>
            <p>Nothing has been added in this category yet.</p>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setCategory('All')
              }}
            >
              Show all categories
            </button>
          </div>
        ) : (
          <>
            <p className={styles.total} aria-live="polite">
              {shown.length} {shown.length === 1 ? 'expense' : 'expenses'}, total{' '}
              <strong data-testid="shown-total">{formatPaise(shownTotal)}</strong>
            </p>
            <ExpenseTable expenses={shown} memberNames={memberNames} onDelete={setPendingDelete} />
          </>
        )}
      </section>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete this expense?"
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => {
          setPendingDelete(null)
        }}
      >
        {pendingDelete !== null && (
          <p>
            “{pendingDelete.description}” ({formatPaise(pendingDelete.amount)}) will be removed and everyone’s balance
            will be updated. This can’t be undone.
          </p>
        )}
      </ConfirmDialog>
    </div>
  )
}
