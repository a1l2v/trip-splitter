import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { AvatarStack } from '../components/MemberAvatar'
import { RollingNumber } from '../components/RollingNumber'
import { CategoryIcon, FilterIcon, GridIcon, PlusIcon, ReceiptIcon } from '../components/icons'
import { Select } from '../components/Select'
import type { SelectOption } from '../components/Select'
import { BalanceList } from '../features/expenses/BalanceList'
import { ExpenseDetails } from '../features/expenses/ExpenseDetails'
import { ExpenseTable } from '../features/expenses/ExpenseTable'
import { FlashMessage } from '../features/expenses/FlashMessage'
import { SettleUp } from '../features/expenses/SettleUp'
import type { FlashTone } from '../features/expenses/FlashMessage'
import { readAddedId, readFlash } from '../features/expenses/flash'
import { cx } from '../lib/classNames'
import { formatDateRange } from '../lib/date'
import { formatPaise } from '../lib/money'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectBalances, selectExpensesNewestFirst, selectMemberTones, selectMembers } from '../store/selectors'
import { expenseDeleted } from '../store/tripSlice'
import { CATEGORIES } from '../types'
import type { Category, Expense } from '../types'
import styles from './ExpensesPage.module.css'

type CategoryFilter = Category | 'All'

interface Flash {
  message: string
  tone: FlashTone
  /** Changes for every new toast, so a second one restarts its timer and animation. */
  id: number
}

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`
}

export function ExpensesPage() {
  const dispatch = useAppDispatch()
  const expenses = useAppSelector(selectExpensesNewestFirst)
  const balances = useAppSelector(selectBalances)
  const tones = useAppSelector(selectMemberTones)
  const members = useAppSelector(selectMembers)

  // UI-only state lives in the component, not in Redux.
  const [category, setCategory] = useState<CategoryFilter>('All')
  const [pendingDelete, setPendingDelete] = useState<Expense | null>(null)
  // By id, so the panel always shows the stored expense and closes if it goes.
  const [viewingId, setViewingId] = useState<string | null>(null)
  const viewing = expenses.find((expense) => expense.id === viewingId) ?? null

  const location = useLocation()
  const navigate = useNavigate()
  const [flash, setFlash] = useState<Flash | null>(() => {
    const message = readFlash(location.state)
    return message === null ? null : { message, tone: 'success', id: 0 }
  })
  // Read once: the history entry is cleared below, but the row should still glow.
  const [addedId] = useState(() => readAddedId(location.state))
  const [leavingId, setLeavingId] = useState<string | null>(null)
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

  const tripTotal = expenses.reduce((sum, expense) => sum + expense.amount, 0)
  // Newest first, so the last expense is the trip's first day.
  const firstDay = expenses.at(-1)?.date
  const lastDay = expenses[0]?.date
  const tripDates = firstDay === undefined || lastDay === undefined ? null : formatDateRange(firstDay, lastDay)
  const filterOptions: SelectOption<CategoryFilter>[] = [
    {
      value: 'All',
      label: 'All categories',
      icon: (
        <span className="cat-icon" aria-hidden="true">
          <GridIcon size={16} />
        </span>
      ),
      meta: String(expenses.length),
    },
    ...CATEGORIES.map((option) => ({
      value: option,
      label: option,
      icon: (
        <span className="cat-icon" data-category={option} aria-hidden="true">
          <CategoryIcon category={option} size={16} />
        </span>
      ),
      meta: String(expenses.filter((expense) => expense.category === option).length),
    })),
  ]
  const shown = category === 'All' ? expenses : expenses.filter((expense) => expense.category === category)
  const shownTotal = shown.reduce((sum, expense) => sum + expense.amount, 0)

  // Close the dialog and start the row's exit; the delete happens in `finishDelete`
  // once the row has slid out (straight away when there is no animation).
  function confirmDelete() {
    if (pendingDelete === null) return
    setLeavingId(pendingDelete.id)
    focusListAfterDelete.current = true
    setPendingDelete(null)
  }

  function finishDelete() {
    const expense = expenses.find((item) => item.id === leavingId)
    setLeavingId(null)
    if (expense === undefined) return
    dispatch(expenseDeleted(expense.id))
    setFlash({
      message: `"${expense.description}" was deleted.`,
      tone: 'danger',
      id: (flash?.id ?? 0) + 1,
    })
  }

  return (
    <div className={styles.page}>
      <title>Expenses · Trip Splitter</title>
      <header className={styles.pageHeader}>
        <div className={styles.titleBlock}>
          <h1>Expenses</h1>
          <p className={styles.trip}>
            <AvatarStack members={members} tones={tones} max={5} />
            <span>
              {tripDates !== null && (
                <>
                  <time dateTime={firstDay}>{tripDates}</time>
                  <span aria-hidden="true"> · </span>
                  <span className="visually-hidden">, </span>
                </>
              )}
              {plural(members.length, 'person', 'people')}
            </span>
          </p>
        </div>
        <dl className={styles.stats}>
          <div className={styles.stat}>
            <dt>Total spent</dt>
            <dd>
              <RollingNumber id="total-spent" value={formatPaise(tripTotal)} />
            </dd>
          </div>
          <div className={styles.stat}>
            <dt>Expenses</dt>
            <dd>
              <RollingNumber id="expense-count" value={String(expenses.length)} />
            </dd>
          </div>
        </dl>
      </header>

      {flash !== null && (
        <FlashMessage
          key={flash.id}
          message={flash.message}
          tone={flash.tone}
          onDismiss={() => {
            setFlash(null)
          }}
        />
      )}

      <section aria-labelledby="balances-heading" className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 id="balances-heading">Balances</h2>
          <p className={styles.sectionNote}>What each person gets back or owes after every expense.</p>
        </div>
        <BalanceList balances={balances} tones={tones} />
      </section>

      {expenses.length > 0 && (
        <section aria-labelledby="settle-heading" className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 id="settle-heading">Settle up</h2>
            <p className={styles.sectionNote}>The fewest payments that leave everyone square.</p>
          </div>
          <SettleUp balances={balances} tones={tones} />
        </section>
      )}

      <section aria-labelledby="expenses-heading" className={styles.section}>
        <div className={styles.listHeader}>
          <div className={styles.sectionHeader}>
            <h2 id="expenses-heading" ref={listHeadingRef} tabIndex={-1}>
              All expenses
            </h2>
            {shown.length > 0 && (
              <p className={cx(styles.sectionNote, styles.summary)} aria-live="polite">
                <span>{plural(shown.length, 'expense', 'expenses')}</span>
                <span className="visually-hidden">, total</span>
                <strong data-testid="shown-total">
                  <RollingNumber id="shown-total" value={formatPaise(shownTotal)} />
                </strong>
              </p>
            )}
          </div>
          {expenses.length > 0 && (
            <div className={styles.filter}>
              <label htmlFor="category-filter" className={styles.filterLabel}>
                <FilterIcon size={16} />
                Category
              </label>
              <Select
                id="category-filter"
                value={category}
                options={filterOptions}
                placeholder="All categories"
                align="end"
                onChange={setCategory}
              />
            </div>
          )}
        </div>

        {expenses.length === 0 ? (
          <div className={styles.empty}>
            <span className={styles.emptyIcon}>
              <ReceiptIcon size={24} />
            </span>
            <p className={styles.emptyTitle}>No expenses yet</p>
            <p>Add the first thing someone paid for on the trip.</p>
            <Link to="/expenses/new" className="btn btn-primary">
              <PlusIcon size={16} />
              Add expense
            </Link>
          </div>
        ) : shown.length === 0 ? (
          <div className={styles.empty}>
            <span className={styles.emptyIcon}>
              <FilterIcon size={24} />
            </span>
            <p className={styles.emptyTitle}>No {category} expenses</p>
            <p>Nobody has added an expense in this category.</p>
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
          <ExpenseTable
            expenses={shown}
            members={members}
            tones={tones}
            onDelete={setPendingDelete}
            onOpen={(expense) => {
              setViewingId(expense.id)
            }}
            highlightId={addedId}
            leavingId={leavingId}
            onLeft={finishDelete}
          />
        )}
      </section>

      <ExpenseDetails
        expense={viewing}
        members={members}
        tones={tones}
        onClose={() => {
          setViewingId(null)
        }}
        onDelete={(expense) => {
          setViewingId(null)
          setPendingDelete(expense)
        }}
      />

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
            &quot;{pendingDelete.description}&quot; for {formatPaise(pendingDelete.amount)} will be removed, and every
            balance will update. You can&apos;t undo this.
          </p>
        )}
      </ConfirmDialog>
    </div>
  )
}
