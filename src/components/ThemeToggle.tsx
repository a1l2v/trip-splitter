import { otherTheme } from '../lib/theme'
import { MoonIcon, SunIcon } from './icons'
import styles from './ThemeToggle.module.css'
import { useTheme } from './useTheme'

/** Shows a moon in light mode and a sun in dark mode; clicking switches theme. */
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const label = `Switch to ${otherTheme(theme)} theme`

  return (
    <button type="button" className={styles.toggle} aria-label={label} title={label} onClick={toggleTheme}>
      {/* The key restarts the entry animation each time the icon changes. */}
      <span key={theme} className={styles.icon}>
        {theme === 'dark' ? <SunIcon size={18} /> : <MoonIcon size={18} />}
      </span>
    </button>
  )
}
