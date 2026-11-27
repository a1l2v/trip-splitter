import { useEffect, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { DatePicker } from '../../components/DatePicker'
import { AlertIcon, CategoryIcon, CheckIcon } from '../../components/icons'
import { Select } from '../../components/Select'
import type { SelectOption } from '../../components/Select'
import { canAnimate } from '../../lib/motion'
import { memberTone } from '../../lib/members'
import { DESCRIPTION_MAX_LENGTH, emptyFormValues, validateExpenseForm } from '../../lib/validation'
import type { ExpenseFormErrors, ExpenseFormValues } from '../../lib/validation'
import { CATEGORIES } from '../../types'
import type { Category, ExpenseDraft, Member } from '../../types'
import { Field } from './Field'
import { fieldAria } from './fieldAria'
import { SplitFields } from './SplitFields'
import { SplitPreview } from './SplitPreview'
import styles from './ExpenseForm.module.css'

interface ExpenseFormProps {
  members: readonly Member[]
  /** Member id -> colour, for the live preview. */
  tones?: Readonly<Record<string, number>>
  /** YYYY-MM-DD; the default date and the latest allowed date. */
  today: string
  onSave: (expense: ExpenseDraft) => void
  onCancel: () => void
}

const CATEGORY_OPTIONS: SelectOption<Category>[] = CATEGORIES.map((category) => ({
  value: category,
  label: category,
  icon: (
    <span className="cat-icon" data-category={category} aria-hidden="true">
      <CategoryIcon category={category} size={16} />
    </span>
  ),
}))

function countErrors(errors: ExpenseFormErrors): number {
  const { shares, ...fields } = errors
  return Object.keys(fields).length + (shares === undefined ? 0 : Object.keys(shares).length)
}

/**
 * The form keeps raw strings in one `values` object. Errors are not stored:
 * they are recalculated from `values` on every render once the user has
 * pressed Save, so they always match what is on screen.
 */
export function ExpenseForm({ members, tones = {}, today, onSave, onCancel }: ExpenseFormProps) {
  const [values, setValues] = useState<ExpenseFormValues>(() => emptyFormValues(members, today))
  const [submitCount, setSubmitCount] = useState(0)
  const formRef = useRef<HTMLFormElement>(null)

  const result = validateExpenseForm(values, members, today)
  const errors: ExpenseFormErrors = submitCount > 0 && !result.ok ? result.errors : {}
  const errorCount = countErrors(errors)

  // After a failed Save, move focus to the first field with an error and
  // give every field with an error a short shake.
  useEffect(() => {
    if (submitCount === 0) return
    const form = formRef.current
    const invalid = [...(form?.querySelectorAll<HTMLElement>('[aria-invalid="true"]') ?? [])]
    invalid[0]?.focus()
    if (!canAnimate(form)) return
    const boxes = new Set(
      invalid.map((element) => element.closest(`.${styles.field}, .${styles.shareRow}, .${styles.chips}`) ?? element),
    )
    for (const box of boxes) {
      box.animate(
        [
          { transform: 'none' },
          { transform: 'translateX(-6px)' },
          { transform: 'translateX(5px)' },
          { transform: 'translateX(-3px)' },
          { transform: 'translateX(2px)' },
          { transform: 'none' },
        ],
        { duration: 400, easing: 'ease-out' },
      )
    }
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
  const payerOptions: SelectOption<string>[] = members.map((member, index) => ({
    value: member.id,
    label: member.name,
    icon: (
      <span className="avatar avatar-sm" data-tone={memberTone(index)} aria-hidden="true">
        {member.name.charAt(0).toUpperCase()}
      </span>
    ),
  }))

  return (
    <div className={styles.layout}>
      <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate>
        {errorCount > 0 && (
          <p className={styles.errorSummary}>
            <AlertIcon size={18} />
            {errorCount === 1
              ? 'Fix the highlighted field to save this expense.'
              : `Fix the ${errorCount} highlighted fields to save this expense.`}
          </p>
        )}

        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Details</h2>

          <Field
            id="description"
            label="Description"
            error={errors.description}
            hint={`${descriptionLength}/${DESCRIPTION_MAX_LENGTH} characters`}
          >
            <input
              id="description"
              type="text"
              className="input"
              autoComplete="off"
              placeholder="Beach shack dinner"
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
              <Select
                id="paidBy"
                value={values.paidBy}
                options={payerOptions}
                placeholder="Choose who paid"
                onChange={(memberId) => {
                  update('paidBy', memberId)
                }}
                {...fieldAria('paidBy', errors.paidBy)}
              />
            </Field>
          </div>

          <div className={styles.row}>
            <Field id="date" label="Date" error={errors.date}>
              <DatePicker
                id="date"
                value={values.date}
                max={today}
                onChange={(date) => {
                  update('date', date)
                }}
                {...fieldAria('date', errors.date)}
              />
            </Field>

            <Field id="category" label="Category" error={errors.category}>
              <Select
                id="category"
                value={values.category}
                options={CATEGORY_OPTIONS}
                placeholder="Choose a category"
                onChange={(category) => {
                  update('category', category)
                }}
                {...fieldAria('category', errors.category)}
              />
            </Field>
          </div>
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
            <CheckIcon size={16} />
            Save
          </button>
        </div>
      </form>
      <SplitPreview values={values} members={members} tones={tones} />
    </div>
  )
}
