import { balanceStatus, describeBalance } from '../../lib/balances'
import type { MemberBalance } from '../../lib/balances'
import { cx } from '../../lib/classNames'
import styles from './BalanceList.module.css'

interface BalanceListProps {
  balances: readonly MemberBalance[]
}

export function BalanceList({ balances }: BalanceListProps) {
  return (
    <ul className={styles.list}>
      {balances.map(({ member, balance }) => (
        <li key={member.id} className={cx(styles.card, styles[balanceStatus(balance)])}>
          <span className={styles.name}>{member.name}</span>
          <span className={styles.amount}>{describeBalance(balance)}</span>
        </li>
      ))}
    </ul>
  )
}
