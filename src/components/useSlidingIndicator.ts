import { useLayoutEffect } from 'react'
import type { RefObject } from 'react'

/**
 * Moves `indicator` under the option `findChosen` returns from `container`,
 * so a segmented control's highlight slides to the chosen option. It moves
 * without animating the first time, and follows along when the window resizes.
 * Pass a `key` that changes whenever the chosen option does.
 */
export function useSlidingIndicator(
  containerRef: RefObject<HTMLElement | null>,
  indicatorRef: RefObject<HTMLElement | null>,
  findChosen: (container: HTMLElement) => HTMLElement | null,
  key: string,
) {
  useLayoutEffect(() => {
    const container = containerRef.current
    const indicator = indicatorRef.current
    if (container === null || indicator === null) return
    function place() {
      const chosen = container === null ? null : findChosen(container)
      if (chosen === null || indicator === null) {
        if (indicator !== null) indicator.style.opacity = '0'
        return
      }
      indicator.style.opacity = '1'
      indicator.style.width = `${String(chosen.offsetWidth)}px`
      indicator.style.transform = `translateX(${String(chosen.offsetLeft)}px)`
    }
    place()
    // Only animate moves after the first placement.
    indicator.dataset.ready = 'true'
    window.addEventListener('resize', place)
    return () => {
      window.removeEventListener('resize', place)
    }
    // findChosen is read fresh on each run; `key` says when to run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerRef, indicatorRef, key])
}
