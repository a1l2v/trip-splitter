import { RollingNumber } from '../../components/RollingNumber'
import { balanceStatus } from '../../lib/balances'
import type { BalanceStatus, MemberBalance } from '../../lib/balances'
import { cx } from '../../lib/classNames'
import { formatPaise } from '../../lib/money'
import styles from './BalanceList.module.css'

interface BalanceListProps {
  balances: readonly MemberBalance[]
}

const STATUS_LABELS: Record<BalanceStatus, string> = {
  getsBack: 'gets back',
  owes: 'owes',
  settled: 'settled up',
}

export function BalanceList({ balances }: BalanceListProps) {
  return (
    <ul className={styles.list}>
      {balances.map(({ member, balance }) => {
        const status = balanceStatus(balance)
        return (
          <li key={member.id} className={cx(styles.item, styles[status])}>
            <span className={styles.who}>
              <span className="avatar" aria-hidden="true">
                {member.name.charAt(0).toUpperCase()}
              </span>
              <span className={styles.name}>{member.name}</span>
            </span>
            <span className={styles.figure}>
              <span className={styles.label}>{STATUS_LABELS[status]}</span>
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
          </li>
        )
      })}
    </ul>
  )
}
