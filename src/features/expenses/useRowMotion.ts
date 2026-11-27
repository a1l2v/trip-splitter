import { useLayoutEffect } from 'react'
import type { RefObject } from 'react'
import { EASE_OUT, canAnimate } from '../../lib/motion'

/**
 * Where each row sat last time, by expense id. It outlives the page, so coming
 * back from Add expense still knows where the old rows were and which is new.
 */
const lastTops = new Map<string, number>()

/**
 * Smooths every change to the list (FLIP: measure, then animate from the old
 * spot). Rows that moved slide to their new place, rows that weren't there
 * before fade in from above, and so the list never jumps.
 */
export function useRowMotion(listRef: RefObject<HTMLElement | null>, ids: readonly string[]) {
  const key = ids.join(' ')

  useLayoutEffect(() => {
    const list = listRef.current
    if (list === null) return
    const rows = [...list.querySelectorAll<HTMLElement>('[data-row-id]')]
    const firstVisit = lastTops.size === 0
    const animate = canAnimate(list)

    const tops = new Map<string, number>()
    for (const row of rows) {
      const id = row.dataset.rowId
      if (id === undefined) continue
      // offsetTop is the laid-out spot, ignoring any slide already running, so
      // measuring mid-animation (or twice, as React's dev mode does) stays right.
      const top = row.offsetTop
      tops.set(id, top)
      if (!animate || firstVisit) continue

      const before = lastTops.get(id)
      if (before === undefined) {
        row.animate(
          [
            { opacity: 0, transform: 'translateY(-12px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 420, delay: 80, easing: EASE_OUT, fill: 'backwards' },
        )
      } else if (Math.abs(before - top) > 0.5) {
        row.animate([{ transform: `translateY(${String(before - top)}px)` }, { transform: 'none' }], {
          duration: 480,
          easing: EASE_OUT,
        })
      }
    }

    lastTops.clear()
    for (const [id, top] of tops) lastTops.set(id, top)
  }, [listRef, key])
}
