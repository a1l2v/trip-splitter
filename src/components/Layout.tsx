import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import styles from './Layout.module.css'
import { Navbar } from './Navbar'

export function Layout() {
  const { pathname } = useLocation()

  // A new page starts at the top, not at the scroll position of the last one.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
      <a className={styles.skipLink} href="#main">
        Skip to content
      </a>
      <Navbar />
      <main id="main" className={styles.main}>
        {/* The key replays the entry animation on every page change. */}
        <div key={pathname} className={styles.page}>
          <Outlet />
        </div>
      </main>
    </>
  )
}
