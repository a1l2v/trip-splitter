import { useEffect } from 'react'
import type { RefObject } from 'react'

/** Calls `onDismiss` when the pointer goes down outside `ref` while `open` is true. */
export function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, onDismiss: () => void) {
  useEffect(() => {
    if (!open) return
    function handlePointerDown(event: PointerEvent) {
      const root = ref.current
      if (root !== null && event.target instanceof Node && !root.contains(event.target)) onDismiss()
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [ref, open, onDismiss])
}
