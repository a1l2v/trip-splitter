import { useRef } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { cx } from '../lib/classNames'
import { LogoMark, PlusIcon } from './icons'
import styles from './Navbar.module.css'
import { ThemeToggle } from './ThemeToggle'
import { useSlidingIndicator } from './useSlidingIndicator'

export function Navbar() {
  const { pathname } = useLocation()
  const linksRef = useRef<HTMLUListElement>(null)
  const indicatorRef = useRef<HTMLSpanElement>(null)
  // The white highlight slides to the current page's link.
  useSlidingIndicator(linksRef, indicatorRef, (links) => links.querySelector('[aria-current="page"]'), pathname)

  return (
    <header className={styles.header}>
      <nav className={styles.nav} aria-label="Main">
        <Link to="/" className={styles.brand}>
          <LogoMark size={32} />
          <span className={styles.brandName}>Trip Splitter</span>
        </Link>
        <ul ref={linksRef} className={styles.links}>
          <li className={styles.indicatorItem} aria-hidden="true">
            <span ref={indicatorRef} className={styles.indicator} />
          </li>
          <li>
            {/* `end` so "/" is only active on the Expenses page itself. NavLink also sets aria-current="page". */}
            <NavLink to="/" end className={({ isActive }) => cx(styles.link, isActive && styles.active)}>
              Expenses
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/expenses/new"
              className={({ isActive }) => cx(styles.link, styles.addLink, isActive && styles.active)}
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
