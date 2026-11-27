import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { loadTheme, otherTheme, saveTheme } from '../lib/theme'
import type { Theme } from '../lib/theme'
import { canAnimate } from '../lib/motion'

/** The theme until the user picks one. */
const DEFAULT_THEME: Theme = 'dark'

/** Matches --color-bg in src/index.css. */
const THEME_COLOR: Record<Theme, string> = { light: '#f5f4f1', dark: '#131211' }

function localStorageOrNull(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

/** The current theme and a function to flip it. Dark until the user picks light. */
export function useTheme(): { theme: Theme; toggleTheme: () => void } {
  const [theme, setTheme] = useState<Theme>(() => loadTheme(localStorageOrNull()) ?? DEFAULT_THEME)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    // Colours the browser bar on phones to match the page background.
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme])
  }, [theme])

  function toggleTheme() {
    const next = otherTheme(theme)
    saveTheme(localStorageOrNull(), next)
    const root = document.documentElement
    // Crossfade the whole page between the two themes where the browser can.
    if (!('startViewTransition' in document) || !canAnimate(root)) {
      setTheme(next)
      return
    }
    document.startViewTransition(() => {
      flushSync(() => {
        setTheme(next)
      })
      root.dataset.theme = next
    })
  }

  return { theme, toggleTheme }
}
