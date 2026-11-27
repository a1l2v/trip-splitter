import { Outlet } from 'react-router'
import styles from './Layout.module.css'
import { Navbar } from './Navbar'

export function Layout() {
  return (
    <>
      <a className={styles.skipLink} href="#main">
        Skip to content
      </a>
      <Navbar />
      <main id="main" className={styles.main}>
        <Outlet />
      </main>
    </>
  )
}
