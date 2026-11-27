export type Theme = 'light' | 'dark'

/** Where the chosen theme is saved. index.html reads the same key before the app loads. */
export const THEME_STORAGE_KEY = 'trip-splitter:theme'

export function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark'
}

/** The theme the user picked, or null if they never picked one or storage is unreadable. */
export function loadTheme(storage: Pick<Storage, 'getItem'> | null): Theme | null {
  try {
    const value = storage?.getItem(THEME_STORAGE_KEY)
    return isTheme(value) ? value : null
  } catch {
    return null
  }
}

/** Saves the picked theme; a full or blocked storage is ignored. */
export function saveTheme(storage: Pick<Storage, 'setItem'> | null, theme: Theme): void {
  try {
    storage?.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // The toggle still works for this visit.
  }
}

export function otherTheme(theme: Theme): Theme {
  return theme === 'dark' ? 'light' : 'dark'
}
