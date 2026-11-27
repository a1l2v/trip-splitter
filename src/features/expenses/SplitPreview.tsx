import { MemberAvatar } from '../../components/MemberAvatar'
import { RollingNumber } from '../../components/RollingNumber'
import { cx } from '../../lib/classNames'
import { formatPaise } from '../../lib/money'
import { previewSplit } from '../../lib/preview'
import { SPLIT_TYPE_LABELS } from '../../lib/split'
import type { ExpenseFormValues } from '../../lib/validation'
import type { Member } from '../../types'
import styles from './SplitPreview.module.css'

interface SplitPreviewProps {
  values: ExpenseFormValues
  members: readonly Member[]
  tones: Readonly<Record<string, number>>
}

/**
 * A card beside the form on wide screens that shows each person's share as
 * the form is filled in. It repeats what the form already says, so screen
 * readers skip it.
 */
export function SplitPreview({ values, members, tones }: SplitPreviewProps) {
  const { amount, shares } = previewSplit(values, members)
  const payer = members.find((member) => member.id === values.paidBy)
  const assigned = shares.reduce((sum, { share }) => sum + (share ?? 0), 0)
  const description = values.description.trim()

  return (
    <aside className={styles.preview} aria-hidden="true">
      <p className={styles.eyebrow}>Live preview</p>
      <p className={cx(styles.title, description === '' && styles.placeholder)}>
        {description === '' ? 'New expense' : description}
      </p>
      <p className={cx(styles.amount, amount === null && styles.placeholder)}>
        <RollingNumber id="preview-amount" value={formatPaise(amount ?? 0)} />
      </p>
      <p className={styles.payer}>
        {payer === undefined ? (
          <span className={styles.placeholder}>Nobody chosen to pay yet</span>
        ) : (
          <>
            Paid by <MemberAvatar member={payer} tone={tones[payer.id] ?? 0} size="xs" /> <strong>{payer.name}</strong>
          </>
        )}
      </p>

      <div className={styles.splitHeader}>
        <span>Split</span>
        <span>{SPLIT_TYPE_LABELS[values.splitType]}</span>
      </div>

      {shares.length === 0 ? (
        <p className={styles.empty}>Choose who shares this expense.</p>
      ) : (
        <ul className={styles.shares}>
          {shares.map(({ member, share }) => (
            <li
              key={member.id}
              className={cx(styles.share, (share === null || share === 0) && styles.idle)}
              data-tone={tones[member.id] ?? 0}
            >
              <MemberAvatar member={member} tone={tones[member.id] ?? 0} size="xs" />
              <span className={styles.name}>{member.name}</span>
              <span className={styles.figure}>
                {share === null ? '—' : <RollingNumber id={`preview-${member.id}`} value={formatPaise(share)} />}
              </span>
              <span className={styles.bar}>
                <span
                  style={{
                    transform: `scaleX(${String(amount === null || amount === 0 || share === null ? 0 : Math.min(1, share / amount))})`,
                  }}
                />
              </span>
            </li>
          ))}
        </ul>
      )}

      {values.splitType !== 'equal' && amount !== null && (
        <p className={cx(styles.total, assigned === amount && styles.complete, assigned > amount && styles.over)}>
          {formatPaise(assigned)} of {formatPaise(amount)} assigned
        </p>
      )}
    </aside>
  )
}
