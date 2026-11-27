import { TrashIcon } from '../../components/icons'
import { cx } from '../../lib/classNames'
import { formatDate } from '../../lib/date'
import { formatPaise } from '../../lib/money'
import { describeSplit } from '../../lib/split'
import type { Expense } from '../../types'
import styles from './ExpenseTable.module.css'

interface ExpenseTableProps {
  expenses: readonly Expense[]
  memberNames: Readonly<Record<string, string>>
  onDelete: (expense: Expense) => void
}

/**
 * A real <table> on wide screens. Below 640px the CSS lays each row out as a
 * card: description and amount on top, date and payer below, then category,
 * split and the delete button.
 */
export function ExpenseTable({ expenses, memberNames, onDelete }: ExpenseTableProps) {
  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Date</th>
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
        <tbody>
          {expenses.map((expense) => (
            <tr key={expense.id}>
              <td data-label="Date" className={styles.date}>
                <time dateTime={expense.date}>{formatDate(expense.date)}</time>
              </td>
              <td data-label="Description" className={styles.description}>
                {expense.description}
              </td>
              <td data-label="Category" className={styles.category}>
                <span className="badge" data-category={expense.category}>
                  {expense.category}
                </span>
              </td>
              <td data-label="Paid by" className={styles.paidBy}>
                {memberNames[expense.paidBy] ?? 'Unknown member'}
              </td>
              <td data-label="Amount" className={cx(styles.numeric, styles.amount)}>
                {formatPaise(expense.amount)}
              </td>
              <td data-label="Split" className={styles.split}>
                {describeSplit(expense.split)}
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
        </tbody>
      </table>
    </div>
  )
}
