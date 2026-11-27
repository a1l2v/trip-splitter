import { useLayoutEffect, useRef } from 'react'
import { AlertIcon, CheckIcon } from '../../components/icons'
import { cx } from '../../lib/classNames'
import { formatPaise, parseAmount } from '../../lib/money'
import { computeShares } from '../../lib/split'
import { assignedFraction, exactSplitProgress, percentSplitProgress } from '../../lib/validation'
import type { ExpenseFormErrors, ExpenseFormValues, SplitProgress } from '../../lib/validation'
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

function initial(member: Member) {
  return member.name.charAt(0).toUpperCase()
}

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
  const segmentedRef = useRef<HTMLDivElement>(null)
  const indicatorRef = useRef<HTMLSpanElement>(null)

  // Slide the white highlight under whichever split type is chosen.
  useLayoutEffect(() => {
    const segmented = segmentedRef.current
    const indicator = indicatorRef.current
    if (segmented === null || indicator === null) return
    function place() {
      const checked = segmented?.querySelector('input:checked')?.closest('label')
      if (checked === null || checked === undefined || indicator === null) return
      indicator.style.width = `${String(checked.offsetWidth)}px`
      indicator.style.transform = `translateX(${String(checked.offsetLeft)}px)`
    }
    place()
    // Only animate moves after the first placement, and keep it right on resize.
    indicator.dataset.ready = 'true'
    window.addEventListener('resize', place)
    return () => {
      window.removeEventListener('resize', place)
    }
  }, [values.splitType])

  return (
    <div className={styles.section}>
      <fieldset className={styles.fieldset}>
        <legend className={styles.sectionTitle}>Split</legend>
        <div ref={segmentedRef} className={styles.segmented}>
          <span ref={indicatorRef} className={styles.indicator} aria-hidden="true" />
          {SPLIT_OPTIONS.map((option) => (
            <label key={option.type} className={styles.segment}>
              <input
                type="radio"
                name="splitType"
                className="visually-hidden"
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

      {/* The key fades the new split's fields in when the type changes. */}
      <div key={values.splitType} className={styles.splitPanel}>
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
            fraction={assignedFraction('exact', values, memberIds)}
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
            fraction={assignedFraction('percent', values, memberIds)}
            onChange={onShareChange}
          />
        )}
      </div>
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
          {
            amount: amountPaise,
            split: { type: 'equal', memberIds: [...selected] },
          },
          members.map((member) => member.id),
        )
      : null

  return (
    <fieldset className={styles.fieldset} aria-describedby={error !== undefined ? SPLIT_ERROR_ID : undefined}>
      <legend className={styles.label}>Split equally between</legend>
      <div className={styles.chips}>
        {members.map((member, index) => {
          const checked = selected.includes(member.id)
          const share = preview?.[member.id]
          return (
            <label
              key={member.id}
              className={cx(styles.chip, error !== undefined && styles.chipInvalid)}
              data-tone={index % 5}
            >
              <input
                type="checkbox"
                className="visually-hidden"
                checked={checked}
                aria-invalid={error !== undefined ? true : undefined}
                onChange={() => {
                  onChange(checked ? selected.filter((id) => id !== member.id) : [...selected, member.id])
                }}
              />
              <span className="avatar" aria-hidden="true">
                {initial(member)}
              </span>
              <span className={styles.chipText}>
                <span className={styles.chipName}>{member.name}</span>
                {checked && share !== undefined && (
                  <>
                    {' '}
                    <span className={cx(styles.chipShare, 'num')}>{formatPaise(share)}</span>
                  </>
                )}
              </span>
              <span className={styles.chipCheck} aria-hidden="true">
                <CheckIcon size={14} />
              </span>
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
  /** 0 to 1: how much is assigned so far, drawn as a fill behind the pill. */
  fraction: number | null
  onChange: (kind: 'exact' | 'percent', memberId: string, value: string) => void
}

function ShareInputs({ kind, legend, members, raw, errors, progress, fraction, onChange }: ShareInputsProps) {
  const splitError = errors.split
  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.label}>{legend}</legend>
      <div className={styles.shareList}>
        {members.map((member, index) => {
          const id = `${kind}-${member.id}`
          const error = errors.shares?.[member.id]
          const describedBy = [
            error !== undefined ? `${id}-error` : null,
            splitError !== undefined ? SPLIT_ERROR_ID : null,
          ]
            .filter((value) => value !== null)
            .join(' ')
          return (
            <div key={member.id} className={styles.shareRow}>
              <span className="avatar" data-tone={index % 5} aria-hidden="true">
                {initial(member)}
              </span>
              <label htmlFor={id} className={styles.shareName}>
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
        <p className={cx(styles.progress, styles[progress.status])} aria-live="polite">
          <span
            className={styles.progressFill}
            style={{ transform: `scaleX(${String(fraction ?? 0)})` }}
            aria-hidden="true"
          />
          {progress.status === 'complete' && <CheckIcon size={15} />}
          {progress.status === 'over' && <AlertIcon size={15} />}
          {progressText(progress)}
        </p>
      )}
    </fieldset>
  )
}

function progressText(progress: SplitProgress): string {
  switch (progress.status) {
    case 'unknown':
      return 'Enter the amount and each share to check the total.'
    case 'complete':
      return 'Adds up exactly.'
    case 'left':
    case 'over':
      return progress.message
  }
}
