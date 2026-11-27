import { Fragment, useEffect, useRef } from 'react'
import { TrashIcon } from '../../components/icons'
import { AvatarStack, MemberAvatar } from '../../components/MemberAvatar'
import { cx } from '../../lib/classNames'
import { formatDayHeading } from '../../lib/date'
import { formatPaise } from '../../lib/money'
import { EASE_OUT, canAnimate } from '../../lib/motion'
import { SPLIT_TYPE_LABELS, describeSplit, splitMemberIds } from '../../lib/split'
import type { Expense, Member } from '../../types'
import styles from './ExpenseTable.module.css'
import { useRowMotion } from './useRowMotion'

interface ExpenseTableProps {
  expenses: readonly Expense[]
  members: readonly Member[]
  /** Member id -> colour, from selectMemberTones. */
  tones: Readonly<Record<string, number>>
  onDelete: (expense: Expense) => void
  /** Opens the details panel for an expense. */
  onOpen: (expense: Expense) => void
  /** The expense that was just added; its row glows for a moment. */
  highlightId?: string | null
  /** The expense being deleted; its row slides out, then `onLeft` runs. */
  leavingId?: string | null
  onLeft?: () => void
}

/**
 * A real <table> on wide screens. Below 640px the CSS lays each row out as a
 * card: description and amount on top, date and payer below, then category,
 * split and the delete button.
 */
export function ExpenseTable({
  expenses,
  members,
  tones,
  onDelete,
  onOpen,
  highlightId = null,
  leavingId = null,
  onLeft,
}: ExpenseTableProps) {
  const bodyRef = useRef<HTMLTableSectionElement>(null)
  const byId = new Map(members.map((member) => [member.id, member]))
  useRowMotion(
    bodyRef,
    expenses.map((expense) => expense.id),
  )

  const leftRef = useRef(onLeft)
  useEffect(() => {
    leftRef.current = onLeft
  }, [onLeft])

  // Slide the deleted row out before it is removed; the rest then close the gap.
  useEffect(() => {
    if (leavingId === null) return
    const rows = bodyRef.current?.querySelectorAll<HTMLElement>('[data-row-id]') ?? []
    const row = [...rows].find((element) => element.dataset.rowId === leavingId) ?? null
    if (row === null || !canAnimate(row)) {
      leftRef.current?.()
      return
    }
    const animation = row.animate(
      [
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: 'translateX(-24px)' },
      ],
      { duration: 240, easing: EASE_OUT, fill: 'forwards' },
    )
    animation.onfinish = () => {
      leftRef.current?.()
    }
    return () => {
      animation.onfinish = null
    }
  }, [leavingId])

  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Description</th>
            <th scope="col">Category</th>
            <th scope="col">Paid by</th>
            <th scope="col" className={styles.numeric}>
              Amount
            </th>
            <th scope="col">Split</th>
            <th scope="col">
              <span className="visually-hidden">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody ref={bodyRef}>
          {groupByDay(expenses).map(({ date, items }) => (
            <Fragment key={date}>
              {/* A heading row for each day; it moves with the rows when the list changes. */}
              <tr data-row-id={`day-${date}`} className={styles.dayRow}>
                <th scope="colgroup" colSpan={6}>
                  <span className={styles.day}>
                    <time dateTime={date}>{formatDayHeading(date)}</time>
                    <span className={styles.dayTotal}>
                      <span className="visually-hidden">, total </span>
                      {formatPaise(items.reduce((sum, expense) => sum + expense.amount, 0))}
                    </span>
                  </span>
                </th>
              </tr>
              {items.map((expense) => (
                <tr
                  key={expense.id}
                  data-row-id={expense.id}
                  className={cx(styles.row, expense.id === highlightId && styles.added)}
                  onClick={(event) => {
                    // The whole row opens the details for a mouse or touch; the
                    // description button does the same for the keyboard.
                    if (event.target instanceof Element && event.target.closest('button') !== null) return
                    onOpen(expense)
                  }}
                >
                  <td data-label="Description" className={styles.description}>
                    <button
                      type="button"
                      className={styles.open}
                      aria-label={`${expense.description}, show details`}
                      onClick={() => {
                        onOpen(expense)
                      }}
                    >
                      {expense.description}
                    </button>
                  </td>
                  <td data-label="Category" className={styles.category}>
                    <span className="badge" data-category={expense.category}>
                      {expense.category}
                    </span>
                  </td>
                  <td data-label="Paid by" className={styles.paidBy}>
                    <PaidBy member={byId.get(expense.paidBy)} tone={tones[expense.paidBy] ?? 0} />
                  </td>
                  <td data-label="Amount" className={cx(styles.numeric, styles.amount)}>
                    {formatPaise(expense.amount)}
                  </td>
                  <td data-label="Split" className={styles.split}>
                    {/* Faces for the eye; the full "Equally, 5 people" for screen readers. */}
                    <span className="visually-hidden">{describeSplit(expense.split)}</span>
                    <span className={styles.splitShown} aria-hidden="true">
                      <AvatarStack
                        members={splitMemberIds(expense.split).flatMap((id) => byId.get(id) ?? [])}
                        tones={tones}
                      />
                      <span className={styles.splitType}>{SPLIT_TYPE_LABELS[expense.split.type]}</span>
                    </span>
                  </td>
                  <td className={styles.actions}>
                    <button
                      type="button"
                      className="icon-btn icon-btn-danger"
                      aria-label={`Delete ${expense.description}`}
                      title="Delete"
                      onClick={() => {
                        onDelete(expense)
                      }}
                    >
                      <TrashIcon size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Expenses are already newest first; this cuts them into one group per date. */
function groupByDay(expenses: readonly Expense[]): { date: string; items: Expense[] }[] {
  const groups: { date: string; items: Expense[] }[] = []
  for (const expense of expenses) {
    const last = groups.at(-1)
    if (last?.date === expense.date) last.items.push(expense)
    else groups.push({ date: expense.date, items: [expense] })
  }
  return groups
}

function PaidBy({ member, tone }: { member: Member | undefined; tone: number }) {
  if (member === undefined) return 'Unknown member'
  return (
    <span className={styles.payer}>
      <MemberAvatar member={member} tone={tone} size="xs" />
      <span className={styles.payerName}>{member.name}</span>
    </span>
  )
}
