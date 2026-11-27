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
 * A real <table> on wide screens. Below 640px the CSS turns each row into a
 * card and shows the column name from `data-label` next to each value.
 */
export function ExpenseTable({ expenses, memberNames, onDelete }: ExpenseTableProps) {
  return (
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
            <td data-label="Date">
              <time dateTime={expense.date}>{formatDate(expense.date)}</time>
            </td>
            <td data-label="Description" className={styles.description}>
              {expense.description}
            </td>
            <td data-label="Category">
              <span className={styles.category}>{expense.category}</span>
            </td>
            <td data-label="Paid by">{memberNames[expense.paidBy] ?? 'Unknown member'}</td>
            <td data-label="Amount" className={styles.numeric}>
              {formatPaise(expense.amount)}
            </td>
            <td data-label="Split">{describeSplit(expense.split)}</td>
            <td className={styles.actions}>
              <button
                type="button"
                className="btn-link-danger"
                aria-label={`Delete ${expense.description}`}
                onClick={() => {
                  onDelete(expense)
                }}
              >
                Delete
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
