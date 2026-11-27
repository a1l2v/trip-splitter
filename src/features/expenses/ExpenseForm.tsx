import { useEffect, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { DESCRIPTION_MAX_LENGTH, emptyFormValues, validateExpenseForm } from '../../lib/validation'
import type { ExpenseFormErrors, ExpenseFormValues } from '../../lib/validation'
import { CATEGORIES } from '../../types'
import type { ExpenseDraft, Member } from '../../types'
import { Field } from './Field'
import { fieldAria } from './fieldAria'
import { SplitFields } from './SplitFields'
import styles from './ExpenseForm.module.css'

interface ExpenseFormProps {
  members: readonly Member[]
  /** YYYY-MM-DD; the default date and the latest allowed date. */
  today: string
  onSave: (expense: ExpenseDraft) => void
  onCancel: () => void
}

/**
 * The form keeps raw strings in one `values` object. Errors are not stored:
 * they are recalculated from `values` on every render once the user has
 * pressed Save, so they always match what is on screen.
 */
export function ExpenseForm({ members, today, onSave, onCancel }: ExpenseFormProps) {
  const [values, setValues] = useState<ExpenseFormValues>(() => emptyFormValues(members, today))
  const [submitCount, setSubmitCount] = useState(0)
  const formRef = useRef<HTMLFormElement>(null)

  const result = validateExpenseForm(values, members, today)
  const errors: ExpenseFormErrors = submitCount > 0 && !result.ok ? result.errors : {}

  // After a failed Save, move focus to the first field with an error.
  useEffect(() => {
    if (submitCount === 0) return
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [submitCount])

  function update<K extends keyof ExpenseFormValues>(key: K, value: ExpenseFormValues[K]) {
    setValues((previous) => ({ ...previous, [key]: value }))
  }

  function updateShare(kind: 'exact' | 'percent', memberId: string, value: string) {
    const key = kind === 'exact' ? 'exactShares' : 'percentShares'
    setValues((previous) => ({ ...previous, [key]: { ...previous[key], [memberId]: value } }))
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitCount((count) => count + 1)
    if (result.ok) onSave(result.expense)
  }

  const descriptionLength = values.description.trim().length

  return (
    <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate>
      <Field
        id="description"
        label="Description"
        error={errors.description}
        hint={`${descriptionLength}/${DESCRIPTION_MAX_LENGTH} characters`}
      >
        <input
          id="description"
          type="text"
          autoComplete="off"
          placeholder="e.g. Beach shack dinner"
          value={values.description}
          onChange={(event) => {
            update('description', event.target.value)
          }}
          {...fieldAria('description', errors.description, true)}
        />
      </Field>

      <div className={styles.row}>
        <Field id="amount" label="Amount (₹)" error={errors.amount}>
          <div className={styles.affixInput}>
            <span aria-hidden="true">₹</span>
            <input
              id="amount"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              value={values.amount}
              onChange={(event) => {
                update('amount', event.target.value)
              }}
              {...fieldAria('amount', errors.amount)}
            />
          </div>
        </Field>

        <Field id="paidBy" label="Paid by" error={errors.paidBy}>
          <select
            id="paidBy"
            value={values.paidBy}
            onChange={(event) => {
              update('paidBy', event.target.value)
            }}
            {...fieldAria('paidBy', errors.paidBy)}
          >
            <option value="">Choose who paid</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className={styles.row}>
        <Field id="date" label="Date" error={errors.date}>
          <input
            id="date"
            type="date"
            max={today}
            value={values.date}
            onChange={(event) => {
              update('date', event.target.value)
            }}
            {...fieldAria('date', errors.date)}
          />
        </Field>

        <Field id="category" label="Category" error={errors.category}>
          <select
            id="category"
            value={values.category}
            onChange={(event) => {
              update('category', event.target.value)
            }}
            {...fieldAria('category', errors.category)}
          >
            <option value="">Choose a category</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <SplitFields
        members={members}
        values={values}
        errors={errors}
        onSplitTypeChange={(type) => {
          update('splitType', type)
        }}
        onEqualMembersChange={(memberIds) => {
          update('equalMemberIds', memberIds)
        }}
        onShareChange={updateShare}
      />

      <div className={styles.actions}>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          Save
        </button>
      </div>
    </form>
  )
}
