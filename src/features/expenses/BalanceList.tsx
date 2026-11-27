import { useState } from 'react'
import { MemberAvatar } from '../../components/MemberAvatar'
import { RollingNumber } from '../../components/RollingNumber'
import { useCaughtUp } from '../../components/useCaughtUp'
import { balanceStatus } from '../../lib/balances'
import type { BalanceStatus, MemberBalance } from '../../lib/balances'
import { cx } from '../../lib/classNames'
import { formatPaise } from '../../lib/money'
import type { Member } from '../../types'
import styles from './BalanceList.module.css'

interface BalanceListProps {
  balances: readonly MemberBalance[]
  /** Member id -> colour, so each person's avatar matches the rest of the app. */
  tones?: Readonly<Record<string, number>>
}

const STATUS_LABELS: Record<BalanceStatus, string> = {
  getsBack: 'gets back',
  owes: 'owes',
  settled: 'settled up',
}

/** Each bar's last length, by member, so bars grow from where they were. */
const lastShares = new Map<string, number>()
/** Each member's last status, so a change can be shown with a pulse. */
const lastStatuses = new Map<string, BalanceStatus>()

export function BalanceList({ balances, tones = {} }: BalanceListProps) {
  // Bars are relative to the biggest balance, so the largest one is full width.
  const largest = Math.max(0, ...balances.map(({ balance }) => Math.abs(balance)))
  return (
    <ul className={styles.list}>
      {balances.map(({ member, balance }) => (
        <BalanceCard
          key={member.id}
          member={member}
          tone={tones[member.id] ?? 0}
          balance={balance}
          share={largest === 0 ? 0 : Math.abs(balance) / largest}
        />
      ))}
    </ul>
  )
}

interface BalanceCardProps {
  member: Member
  tone: number
  balance: number
  /** 0 to 1: this balance compared with the largest one. */
  share: number
}

function BalanceCard({ member, tone, balance, share }: BalanceCardProps) {
  const status = balanceStatus(balance)
  // The first time ever, bars grow from nothing; after that, from their last length.
  const shownShare = useCaughtUp(lastShares, member.id, share, 0)
  const shownStatus = useCaughtUp(lastStatuses, member.id, status)

  // Count status changes, so the card can pulse once per change.
  const [previousStatus, setPreviousStatus] = useState(shownStatus)
  const [pulses, setPulses] = useState(0)
  if (shownStatus !== previousStatus) {
    setPreviousStatus(shownStatus)
    setPulses((count) => count + 1)
  }

  return (
    <li className={cx(styles.item, styles[status])}>
      {pulses > 0 && <span key={pulses} className={styles.pulse} aria-hidden="true" />}
      <span className={styles.who}>
        <MemberAvatar member={member} tone={tone} />
        <span className={styles.name}>{member.name}</span>
      </span>
      <span className={styles.figure}>
        <span key={status} className={cx(styles.label, pulses > 0 && styles.labelChanged)}>
          {STATUS_LABELS[status]}
        </span>
        {status !== 'settled' && (
          <>
            {' '}
            <RollingNumber
              id={`balance-${member.id}`}
              value={formatPaise(Math.abs(balance))}
              className={styles.amount}
            />
          </>
        )}
      </span>
      <span className={styles.bar} aria-hidden="true">
        <span className={styles.fill} style={{ transform: `scaleX(${String(shownShare)})` }} />
      </span>
    </li>
  )
}
