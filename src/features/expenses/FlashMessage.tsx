import styles from './FlashMessage.module.css'

interface FlashMessageProps {
  message: string
  onDismiss: () => void
}

export function FlashMessage({ message, onDismiss }: FlashMessageProps) {
  return (
    <div className={styles.flash} role="status">
      <span>{message}</span>
      <button type="button" className={styles.dismiss} onClick={onDismiss} aria-label="Dismiss message">
        ×
      </button>
    </div>
  )
}
