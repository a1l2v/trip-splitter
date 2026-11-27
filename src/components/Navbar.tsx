import { NavLink } from 'react-router'
import { cx } from '../lib/classNames'
import styles from './Navbar.module.css'

const linkClass = ({ isActive }: { isActive: boolean }) => cx(styles.link, isActive && styles.active)

export function Navbar() {
  return (
    <header className={styles.header}>
      <nav className={styles.nav} aria-label="Main">
        <span className={styles.brand}>Trip Splitter</span>
        <ul className={styles.links}>
          <li>
            {/* `end` so "/" is only active on the Expenses page itself. NavLink also sets aria-current="page". */}
            <NavLink to="/" end className={linkClass}>
              Expenses
            </NavLink>
          </li>
          <li>
            <NavLink to="/expenses/new" className={linkClass}>
              Add expense
            </NavLink>
          </li>
        </ul>
      </nav>
    </header>
  )
}
