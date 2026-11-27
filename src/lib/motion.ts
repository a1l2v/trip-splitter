/** The app's standard ease-out, the same curve as --ease-out in index.css. */
export const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'

/**
 * True when this element can run Web Animations and the user hasn't asked
 * for less motion. Code that waits for an animation to finish checks this
 * first, so it never waits on one that won't run (tests, reduced motion).
 */
export function canAnimate(element: Element | null): element is Element {
  if (element === null || !('animate' in element)) return false
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
