import { useEffect, useRef, useState } from 'react'
import { CheckIcon, TrashIcon, XIcon } from '../../components/icons'
import { cx } from '../../lib/classNames'
import styles from './FlashMessage.module.css'

/** How long the message stays on screen when nobody is pointing at it or focused inside it. */
const VISIBLE_MS = 6000

export type FlashTone = 'success' | 'danger'

interface FlashMessageProps {
  message: string
  /** Green tick for something added, red bin for something deleted. */
  tone: FlashTone
  onDismiss: () => void
}

export function FlashMessage({ message, tone, onDismiss }: FlashMessageProps) {
  const [paused, setPaused] = useState(false)
  const dismissRef = useRef(onDismiss)

  useEffect(() => {
    dismissRef.current = onDismiss
  }, [onDismiss])

  useEffect(() => {
    if (paused) return
    const timer = window.setTimeout(() => {
      dismissRef.current()
    }, VISIBLE_MS)
    return () => {
      window.clearTimeout(timer)
    }
  }, [paused])

  return (
    <div
      className={cx(styles.flash, styles[tone])}
      role="status"
      onMouseEnter={() => {
        setPaused(true)
      }}
      onMouseLeave={() => {
        setPaused(false)
      }}
      onFocus={() => {
        setPaused(true)
      }}
      onBlur={() => {
        setPaused(false)
      }}
    >
      <span className={styles.icon}>
        {tone === 'danger' ? <TrashIcon size={13} /> : <CheckIcon size={14} />}
      </span>
      <span className={styles.message}>{message}</span>
      <button type="button" className={styles.dismiss} onClick={onDismiss} aria-label="Dismiss message">
        <XIcon size={16} />
      </button>
    </div>
  )
}
