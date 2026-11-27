import { ArrowRightIcon, CheckIcon } from '../../components/icons'
import { MemberAvatar } from '../../components/MemberAvatar'
import type { MemberBalance } from '../../lib/balances'
import { formatPaise } from '../../lib/money'
import { settleUp } from '../../lib/settle'
import styles from './SettleUp.module.css'

interface SettleUpProps {
  balances: readonly MemberBalance[]
  tones: Readonly<Record<string, number>>
}

/** The fewest payments that square everyone up, as "Meera pays Aarav ₹8,112.50". */
export function SettleUp({ balances, tones }: SettleUpProps) {
  const payments = settleUp(balances)

  if (payments.length === 0) {
    return (
      <p className={styles.done}>
        <span className={styles.doneIcon} aria-hidden="true">
          <CheckIcon size={16} />
        </span>
        Everyone is settled up. Nobody needs to pay anyone.
      </p>
    )
  }

  return (
    <ol className={styles.list}>
      {payments.map(({ from, to, amount }) => (
        <li key={`${from.id}-${to.id}`} className={styles.payment}>
          <span className={styles.person}>
            <MemberAvatar member={from} tone={tones[from.id] ?? 0} size="sm" />
            <span className={styles.name}>{from.name}</span>
          </span>
          <span className={styles.arrow}>
            <span className={styles.pays}>pays</span>
            <ArrowRightIcon size={16} />
          </span>
          <span className={styles.person}>
            <MemberAvatar member={to} tone={tones[to.id] ?? 0} size="sm" />
            <span className={styles.name}>{to.name}</span>
          </span>
          <span className={styles.amount}>{formatPaise(amount)}</span>
        </li>
      ))}
    </ol>
  )
}
