import { useEffect, useState } from 'react'
import { cx } from '../lib/classNames'
import styles from './RollingNumber.module.css'

/**
 * The last value each RollingNumber showed, by `id`. It outlives the page, so
 * when you add an expense and come back to Expenses, the totals roll from the
 * old value to the new one instead of appearing already changed.
 */
const lastShown = new Map<string, string>()

interface RollingNumberProps {
  /** The text to show, already formatted, like "₹42,249.99" or "6". */
  value: string
  /** A stable name for this number, such as "total-spent". */
  id: string
  className?: string
}

/**
 * Shows a formatted number whose digits roll like an odometer when it changes.
 *
 * Each digit is a one-line window over a 0 to 9 column drawn with CSS; the
 * column slides to the new digit. The column lives in `::before` content, so
 * the element's text is the plain value, read once by screen readers.
 */
export function RollingNumber({ value, id, className }: RollingNumberProps) {
  // Start from what this number showed last time, then roll to the new value.
  const [shown, setShown] = useState(() => lastShown.get(id) ?? value)

  useEffect(() => {
    lastShown.set(id, value)
    if (shown === value) return
    // Wait two frames so the old digits are painted before they move.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        setShown(value)
      })
    })
    return () => {
      cancelAnimationFrame(frame)
    }
  }, [id, value, shown])

  // Line up characters from the right, so the units digit stays the units digit
  // when the number gains or loses a place.
  const characters = shown.match(/./gu) ?? []
  return (
    <span className={cx(styles.roll, className)}>
      <span className="visually-hidden">{value}</span>
      <span className={styles.track} aria-hidden="true">
        {characters.map((character, index) => {
          const key = characters.length - index
          return /\d/.test(character) ? (
            <span key={key} className={styles.digit} data-digit={character} />
          ) : (
            <span key={key} className={styles.symbol} data-char={character} />
          )
        })}
      </span>
    </span>
  )
}
