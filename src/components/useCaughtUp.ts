import { useEffect, useState } from 'react'

/**
 * Returns `value`, but one step behind: on first render it returns what this
 * `id` showed last time (from `memory`), then switches to `value` two frames
 * later. CSS transitions on whatever reads it then animate old to new, even
 * when the component has just mounted, like after coming back to a page.
 */
export function useCaughtUp<T>(memory: Map<string, T>, id: string, value: T, first: T = value): T {
  const [shown, setShown] = useState(() => (memory.has(id) ? (memory.get(id) ?? first) : first))

  useEffect(() => {
    memory.set(id, value)
    if (Object.is(shown, value)) return
    // Wait two frames so the old state is painted before it changes.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        setShown(value)
      })
    })
    return () => {
      cancelAnimationFrame(frame)
    }
  }, [memory, id, value, shown])

  return shown
}
