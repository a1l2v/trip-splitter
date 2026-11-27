import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CheckIcon, TrashIcon, XIcon } from '../../components/icons'
import { cx } from '../../lib/classNames'
import { canAnimate } from '../../lib/motion'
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

/**
 * A toast at the bottom of the screen. A thin bar counts down the time left;
 * it pauses while the pointer or focus is on the toast. When it runs out, or
 * the close button is pressed, the toast shrinks away before it is removed.
 *
 * It renders into <body>, so a page's entry animation can't move it.
 */
export function FlashMessage({ message, tone, onDismiss }: FlashMessageProps) {
  const [paused, setPaused] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const toastRef = useRef<HTMLDivElement>(null)
  const dismissRef = useRef(onDismiss)
  // With animations off, a timer does the countdown instead of the bar.
  const [animated] = useState(() => canAnimate(document.documentElement))

  useEffect(() => {
    dismissRef.current = onDismiss
  }, [onDismiss])

  useEffect(() => {
    if (animated || paused) return
    const timer = window.setTimeout(() => {
      dismissRef.current()
    }, VISIBLE_MS)
    return () => {
      window.clearTimeout(timer)
    }
  }, [animated, paused])

  function leave() {
    if (animated) setLeaving(true)
    else dismissRef.current()
  }

  return createPortal(
    <div
      ref={toastRef}
      className={cx(styles.flash, styles[tone], leaving && styles.leaving)}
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
      onAnimationEnd={(event) => {
        if (leaving && event.target === toastRef.current) dismissRef.current()
      }}
    >
      <span className={styles.icon}>
        {tone === 'danger' ? <TrashIcon size={13} /> : <CheckIcon size={14} />}
      </span>
      <span className={styles.message}>{message}</span>
      <button type="button" className={styles.dismiss} onClick={leave} aria-label="Dismiss message">
        <XIcon size={16} />
      </button>
      {animated && (
        <span
          className={cx(styles.countdown, paused && styles.paused)}
          style={{ animationDuration: `${String(VISIBLE_MS)}ms` }}
          aria-hidden="true"
          onAnimationEnd={(event) => {
            event.stopPropagation()
            leave()
          }}
        />
      )}
    </div>,
    document.body,
  )
}
