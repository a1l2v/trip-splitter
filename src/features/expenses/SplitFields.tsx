import { parseAmount, formatPaise } from '../../lib/money'
import { computeShares } from '../../lib/split'
import { exactSplitProgress, percentSplitProgress } from '../../lib/validation'
import type { ExpenseFormErrors, ExpenseFormValues, SplitProgress } from '../../lib/validation'
import { cx } from '../../lib/classNames'
import type { Member, SplitType } from '../../types'
import { FieldError } from './Field'
import styles from './ExpenseForm.module.css'

const SPLIT_OPTIONS: { type: SplitType; label: string }[] = [
  { type: 'equal', label: 'Equally' },
  { type: 'exact', label: 'Exact amounts' },
  { type: 'percent', label: 'Percentages' },
]

function toSplitType(value: string): SplitType | null {
  return SPLIT_OPTIONS.find((option) => option.type === value)?.type ?? null
}

type SplitValues = Pick<
  ExpenseFormValues,
  'amount' | 'splitType' | 'equalMemberIds' | 'exactShares' | 'percentShares'
>

interface SplitFieldsProps {
  members: readonly Member[]
  values: SplitValues
  errors: Pick<ExpenseFormErrors, 'split' | 'shares'>
  onSplitTypeChange: (type: SplitType) => void
  onEqualMembersChange: (memberIds: string[]) => void
  onShareChange: (kind: 'exact' | 'percent', memberId: string, value: string) => void
}

const SPLIT_ERROR_ID = 'split-error'

export function SplitFields({
  members,
  values,
  errors,
  onSplitTypeChange,
  onEqualMembersChange,
  onShareChange,
}: SplitFieldsProps) {
  const memberIds = members.map((member) => member.id)
  const amount = parseAmount(values.amount)

  return (
    <div className={styles.splitArea}>
      <fieldset className={styles.fieldset}>
        <legend className={styles.label}>Split</legend>
        <div className={styles.segmented}>
          {SPLIT_OPTIONS.map((option) => (
            <label key={option.type} className={styles.segment}>
              <input
                type="radio"
                name="splitType"
                value={option.type}
                checked={values.splitType === option.type}
                onChange={(event) => {
                  const type = toSplitType(event.target.value)
                  if (type !== null) onSplitTypeChange(type)
                }}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {values.splitType === 'equal' && (
        <EqualMembers
          members={members}
          selected={values.equalMemberIds}
          amountPaise={amount.ok ? amount.value : null}
          error={errors.split}
          onChange={onEqualMembersChange}
        />
      )}

      {values.splitType === 'exact' && (
        <ShareInputs
          kind="exact"
          legend="Amount for each member"
          members={members}
          raw={values.exactShares}
          errors={errors}
          progress={exactSplitProgress(values, memberIds)}
          onChange={onShareChange}
        />
      )}

      {values.splitType === 'percent' && (
        <ShareInputs
          kind="percent"
          legend="Percentage for each member"
          members={members}
          raw={values.percentShares}
          errors={errors}
          progress={percentSplitProgress(values, memberIds)}
          onChange={onShareChange}
        />
      )}
    </div>
  )
}

interface EqualMembersProps {
  members: readonly Member[]
  selected: readonly string[]
  amountPaise: number | null
  error: string | undefined
  onChange: (memberIds: string[]) => void
}

function EqualMembers({ members, selected, amountPaise, error, onChange }: EqualMembersProps) {
  // Preview each person's share so the extra-paisa rule is visible while typing.
  const preview =
    amountPaise !== null && selected.length > 0
      ? computeShares(
          { amount: amountPaise, split: { type: 'equal', memberIds: [...selected] } },
          members.map((member) => member.id),
        )
      : null

  return (
    <fieldset className={styles.fieldset} aria-describedby={error !== undefined ? SPLIT_ERROR_ID : undefined}>
      <legend className={styles.label}>Split equally between</legend>
      <div className={styles.memberList}>
        {members.map((member) => {
          const checked = selected.includes(member.id)
          const share = preview?.[member.id]
          return (
            <label key={member.id} className={styles.memberRow}>
              <input
                type="checkbox"
                checked={checked}
                aria-invalid={error !== undefined ? true : undefined}
                onChange={() => {
                  onChange(checked ? selected.filter((id) => id !== member.id) : [...selected, member.id])
                }}
              />
              <span className={styles.memberName}>{member.name}</span>
              {checked && share !== undefined && <span className={styles.memberPreview}>{formatPaise(share)}</span>}
            </label>
          )
        })}
      </div>
      {error !== undefined && <FieldError id={SPLIT_ERROR_ID} message={error} />}
    </fieldset>
  )
}

interface ShareInputsProps {
  kind: 'exact' | 'percent'
  legend: string
  members: readonly Member[]
  raw: Record<string, string>
  errors: Pick<ExpenseFormErrors, 'split' | 'shares'>
  progress: SplitProgress
  onChange: (kind: 'exact' | 'percent', memberId: string, value: string) => void
}

function ShareInputs({ kind, legend, members, raw, errors, progress, onChange }: ShareInputsProps) {
  const splitError = errors.split
  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.label}>{legend}</legend>
      <div className={styles.memberList}>
        {members.map((member) => {
          const id = `${kind}-${member.id}`
          const error = errors.shares?.[member.id]
          const describedBy = [error !== undefined ? `${id}-error` : null, splitError !== undefined ? SPLIT_ERROR_ID : null]
            .filter((value) => value !== null)
            .join(' ')
          return (
            <div key={member.id} className={styles.shareRow}>
              <label htmlFor={id} className={styles.memberName}>
                {member.name}
              </label>
              <div className={styles.affixInput}>
                {kind === 'exact' && <span aria-hidden="true">₹</span>}
                <input
                  id={id}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0"
                  value={raw[member.id] ?? ''}
                  aria-invalid={error !== undefined || splitError !== undefined ? true : undefined}
                  aria-describedby={describedBy === '' ? undefined : describedBy}
                  onChange={(event) => {
                    onChange(kind, member.id, event.target.value)
                  }}
                />
                {kind === 'percent' && <span aria-hidden="true">%</span>}
              </div>
              {error !== undefined && <FieldError id={`${id}-error`} message={error} />}
            </div>
          )
        })}
      </div>
      {splitError !== undefined ? (
        <FieldError id={SPLIT_ERROR_ID} message={splitError} />
      ) : (
        <p className={cx(styles.progress, progress.status === 'complete' && styles.progressDone)} aria-live="polite">
          {progressText(progress)}
        </p>
      )}
    </fieldset>
  )
}

function progressText(progress: SplitProgress): string {
  switch (progress.status) {
    case 'unknown':
      return 'Fill in the amount and each share to check the total.'
    case 'complete':
      return 'Adds up exactly.'
    case 'left':
    case 'over':
      return progress.message
  }
}
