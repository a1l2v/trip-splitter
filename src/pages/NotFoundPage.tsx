import { Link } from 'react-router'
import { MapIcon } from '../components/icons'
import styles from './NotFoundPage.module.css'

export function NotFoundPage() {
  return (
    <section className={styles.notFound}>
      <title>Page not found · Trip Splitter</title>
      <span className={styles.icon}>
        <MapIcon size={26} />
      </span>
      <p className={styles.code}>404</p>
      <h1>Page not found</h1>
      <p className={styles.text}>This address has no page. Check the link or go back to the expense list.</p>
      <Link to="/" className="btn btn-primary">
        Back to Expenses
      </Link>
    </section>
  )
}
