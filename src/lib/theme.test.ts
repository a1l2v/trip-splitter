import { describe, expect, it } from 'vitest'
import { THEME_STORAGE_KEY, isTheme, loadTheme, otherTheme, saveTheme } from './theme'

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value)
    },
    data,
  }
}

const brokenStorage = {
  getItem: (): string | null => {
    throw new Error('blocked')
  },
  setItem: () => {
    throw new Error('full')
  },
}

describe('theme', () => {
  it('only accepts "light" and "dark"', () => {
    expect(isTheme('dark')).toBe(true)
    expect(isTheme('light')).toBe(true)
    expect(isTheme('blue')).toBe(false)
    expect(isTheme(null)).toBe(false)
  })

  it('loads a saved theme and ignores anything else', () => {
    expect(loadTheme(memoryStorage({ [THEME_STORAGE_KEY]: 'dark' }))).toBe('dark')
    expect(loadTheme(memoryStorage({ [THEME_STORAGE_KEY]: 'sepia' }))).toBeNull()
    expect(loadTheme(memoryStorage())).toBeNull()
    expect(loadTheme(null)).toBeNull()
    expect(loadTheme(brokenStorage)).toBeNull()
  })

  it('saves a theme and survives storage that throws', () => {
    const storage = memoryStorage()
    saveTheme(storage, 'light')
    expect(storage.data.get(THEME_STORAGE_KEY)).toBe('light')
    expect(() => {
      saveTheme(brokenStorage, 'dark')
    }).not.toThrow()
  })

  it('flips between the two themes', () => {
    expect(otherTheme('light')).toBe('dark')
    expect(otherTheme('dark')).toBe('light')
  })
})
