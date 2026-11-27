import { useEffect, useId, useRef, useState } from 'react'
import { CategoryIcon, TrashIcon, XIcon } from '../../components/icons'
import { MemberAvatar } from '../../components/MemberAvatar'
import { formatLongDate } from '../../lib/date'
import { formatPaise } from '../../lib/money'
import { canAnimate } from '../../lib/motion'
import { SPLIT_TYPE_LABELS, computeShares } from '../../lib/split'
import type { Expense, Member } from '../../types'
import styles from './ExpenseDetails.module.css'

interface ExpenseDetailsProps {
  /** The expense to show, or null when the panel is closed. */
  expense: Expense | null
  members: readonly Member[]
  tones: Readonly<Record<string, number>>
  onClose: () => void
  onDelete: (expense: Expense) => void
}

/**
 * A centred panel with everything about one expense:
 * who paid, how it was split, and what each person owes or gets back from it.
 * Built on the native <dialog>, like ConfirmDialog, for focus trapping and Escape.
 * A click anywhere outside the panel closes it.
 */
export function ExpenseDetails({ expense, members, tones, onClose, onDelete }: ExpenseDetailsProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [closing, setClosing] = useState(false)
  // Where the press started, so dragging a text selection out of the panel doesn't close it.
  const pressedOutside = useRef(false)
  // Keep showing the last expense while the panel slides away.
  const [shown, setShown] = useState(expense)
  if (expense !== null && expense !== shown) setShown(expense)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog === null) return
    if (expense !== null && !dialog.open) {
      setClosing(false)
      dialog.showModal()
    }
    if (expense === null && dialog.open) {
      if (canAnimate(dialog)) setClosing(true)
      else dialog.close()
    }
  }, [expense])

  return (
    <dialog
      ref={dialogRef}
      className={styles.panel}
      data-closing={closing || undefined}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onPointerDown={(event) => {
        // A press on the dimmed backdrop lands on the <dialog> itself, as the panel fills it.
        pressedOutside.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        if (pressedOutside.current && event.target === event.currentTarget) onClose()
        pressedOutside.current = false
      }}
      onAnimationEnd={(event) => {
        if (closing && event.target === event.currentTarget) {
          setClosing(false)
          dialogRef.current?.close()
        }
      }}
    >
      {shown !== null && (
        <DetailsBody
          expense={shown}
          members={members}
          tones={tones}
          titleId={titleId}
          onClose={onClose}
          onDelete={onDelete}
        />
      )}
    </dialog>
  )
}

interface DetailsBodyProps extends Omit<ExpenseDetailsProps, 'expense'> {
  expense: Expense
  titleId: string
}

function DetailsBody({ expense, members, tones, titleId, onClose, onDelete }: DetailsBodyProps) {
  const shares = computeShares(
    expense,
    members.map((member) => member.id),
  )
  const payer = members.find((member) => member.id === expense.paidBy)
  const inSplit = members.filter((member) => shares[member.id] !== undefined)
  const payerShare = shares[expense.paidBy] ?? 0
  const othersOwe = expense.amount - payerShare

  return (
    <div className={styles.inner}>
      <header className={styles.header}>
        <span className="cat-icon" data-category={expense.category} aria-hidden="true">
          <CategoryIcon category={expense.category} size={18} />
        </span>
        <div className={styles.heading}>
          <h2 id={titleId} className={styles.title}>
            {expense.description}
          </h2>
          <p className={styles.meta}>
            <time dateTime={expense.date}>{formatLongDate(expense.date)}</time>
            <span aria-hidden="true"> · </span>
            <span className="visually-hidden">, </span>
            {expense.category}
          </p>
        </div>
        <button type="button" className="icon-btn" aria-label="Close details" onClick={onClose} autoFocus>
          <XIcon size={18} />
        </button>
      </header>

      <div className={styles.scroll}>
        <section className={styles.summary} aria-label="Amount">
          <p className={styles.amount}>{formatPaise(expense.amount)}</p>
          <p className={styles.paidBy}>
            Paid by {payer !== undefined && <MemberAvatar member={payer} tone={tones[payer.id] ?? 0} size="xs" />}
            <strong>{payer?.name ?? 'Unknown member'}</strong>
          </p>
          {payer !== undefined && othersOwe > 0 && (
            <p className={styles.effect}>
              {payer.name} gets back <strong>{formatPaise(othersOwe)}</strong> from the others.
            </p>
          )}
        </section>

        <section className={styles.split} aria-labelledby={`${titleId}-split`}>
          <div className={styles.splitHeader}>
            <h3 id={`${titleId}-split`}>Split</h3>
            <span className={styles.splitType}>
              {SPLIT_TYPE_LABELS[expense.split.type]}, {inSplit.length} {inSplit.length === 1 ? 'person' : 'people'}
            </span>
          </div>
          <ul className={styles.shares}>
            {inSplit.map((member) => {
              const share = shares[member.id] ?? 0
              const isPayer = member.id === expense.paidBy
              return (
                <li key={member.id} className={styles.share} data-tone={tones[member.id] ?? 0}>
                  <MemberAvatar member={member} tone={tones[member.id] ?? 0} size="sm" />
                  <div className={styles.shareText}>
                    <span className={styles.shareName}>{member.name}</span>
                    <span className={styles.shareNote}>
                      {isPayer ? 'Paid, so this is their own part' : `Owes ${payer?.name ?? 'the payer'}`}
                    </span>
                  </div>
                  <div className={styles.shareFigure}>
                    <span className={styles.shareAmount}>{formatPaise(share)}</span>
                    <span className={styles.shareNote}>{shareDetail(expense, member.id)}</span>
                  </div>
                  {/* How big this share is next to the whole expense. */}
                  <span className={styles.shareBar} aria-hidden="true">
                    <span
                      style={{
                        transform: `scaleX(${String(expense.amount === 0 ? 0 : share / expense.amount)})`,
                      }}
                    />
                  </span>
                </li>
              )
            })}
          </ul>
          {payer !== undefined && shares[payer.id] === undefined && (
            <p className={styles.note}>{payer.name} paid but isn&apos;t part of the split.</p>
          )}
        </section>
      </div>

      <footer className={styles.footer}>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            onDelete(expense)
          }}
        >
          <TrashIcon size={16} />
          Delete
        </button>
        <button type="button" className="btn btn-primary" onClick={onClose}>
          Done
        </button>
      </footer>
    </div>
  )
}

/** The input behind each share: "1 of 3 equal parts", "33.33%" or "Exact amount". */
function shareDetail(expense: Expense, memberId: string): string {
  const { split } = expense
  switch (split.type) {
    case 'equal':
      return `1 of ${String(new Set(split.memberIds).size)} equal parts`
    case 'percent':
      return `${String(split.shares[memberId] ?? 0)}%`
    case 'exact':
      return 'Exact amount'
  }
}
