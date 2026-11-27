import { Link, NavLink } from 'react-router'
import { cx } from '../lib/classNames'
import { LogoMark, PlusIcon } from './icons'
import styles from './Navbar.module.css'
import { ThemeToggle } from './ThemeToggle'

export function Navbar() {
  return (
    <header className={styles.header}>
      <nav className={styles.nav} aria-label="Main">
        <Link to="/" className={styles.brand}>
          <LogoMark />
          <span className={styles.brandName}>Trip Splitter</span>
        </Link>
        <ul className={styles.links}>
          <li>
            {/* `end` so "/" is only active on the Expenses page itself. NavLink also sets aria-current="page". */}
            <NavLink to="/" end className={({ isActive }) => cx(styles.link, isActive && styles.active)}>
              Expenses
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/expenses/new"
              className={({ isActive }) => cx(styles.link, styles.addLink, isActive && styles.addActive)}
            >
              <PlusIcon size={16} />
              Add expense
            </NavLink>
          </li>
        </ul>
        <ThemeToggle />
      </nav>
    </header>
  )
}
