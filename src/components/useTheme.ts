import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { loadTheme, otherTheme, saveTheme } from '../lib/theme'
import type { Theme } from '../lib/theme'
import { canAnimate } from '../lib/motion'

const DARK_QUERY = '(prefers-color-scheme: dark)'

/** Matches --color-bg in src/index.css. */
const THEME_COLOR: Record<Theme, string> = { light: '#f5f4f1', dark: '#131211' }

function localStorageOrNull(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function systemTheme(): Theme {
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light'
}

/**
 * The current theme and a function to flip it. Until the user picks one,
 * the theme follows the system setting, including live changes to it.
 */
export function useTheme(): { theme: Theme; toggleTheme: () => void } {
  const [picked, setPicked] = useState<Theme | null>(() => loadTheme(localStorageOrNull()))
  const [system, setSystem] = useState<Theme>(systemTheme)
  const theme = picked ?? system

  useEffect(() => {
    const query = window.matchMedia(DARK_QUERY)
    function handleChange(event: MediaQueryListEvent) {
      setSystem(event.matches ? 'dark' : 'light')
    }
    query.addEventListener('change', handleChange)
    return () => {
      query.removeEventListener('change', handleChange)
    }
  }, [])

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
      setPicked(next)
      return
    }
    document.startViewTransition(() => {
      flushSync(() => {
        setPicked(next)
      })
      root.dataset.theme = next
    })
  }

  return { theme, toggleTheme }
}
