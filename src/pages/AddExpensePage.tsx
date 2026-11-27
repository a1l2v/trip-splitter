import { useState } from 'react'
import { useNavigate } from 'react-router'
import { ExpenseForm } from '../features/expenses/ExpenseForm'
import type { FlashState } from '../features/expenses/flash'
import { todayISO } from '../lib/date'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectMemberTones, selectMembers } from '../store/selectors'
import { expenseAdded } from '../store/tripSlice'
import styles from './AddExpensePage.module.css'

export function AddExpensePage() {
  const members = useAppSelector(selectMembers)
  const tones = useAppSelector(selectMemberTones)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  // Read the date once, so "today" doesn't change while the form is open.
  const [today] = useState(() => todayISO())

  return (
    <div className={styles.page}>
      <title>Add expense · Trip Splitter</title>
      <header className={styles.header}>
        <h1>Add expense</h1>
        <p className={styles.intro}>Record what one person paid, then choose who shares the cost.</p>
      </header>
      <ExpenseForm
        members={members}
        tones={tones}
        today={today}
        onSave={(expense) => {
          const { payload } = dispatch(expenseAdded(expense))
          const state: FlashState = { flash: `"${expense.description}" was added.`, addedId: payload.id }
          void navigate('/', { state })
        }}
        onCancel={() => {
          void navigate('/')
        }}
      />
    </div>
  )
}
