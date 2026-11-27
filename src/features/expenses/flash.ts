/**
 * The "expense added" message travels from the form to the Expenses page in
 * the router's navigation state. That state is `unknown`, so we check it.
 */
export interface FlashState {
  flash: string
}

export function readFlash(state: unknown): string | null {
  if (typeof state !== 'object' || state === null || !('flash' in state)) return null
  return typeof state.flash === 'string' ? state.flash : null
}
