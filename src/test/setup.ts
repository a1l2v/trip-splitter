import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
  localStorage.clear()
  delete document.documentElement.dataset.theme
})

// jsdom has no matchMedia. Report that no media query matches (so no reduced motion), never changing.
window.matchMedia = (query: string): MediaQueryList => ({
  matches: false,
  media: query,
  onchange: null,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
  // The MediaQueryList type still requires these old methods; the app never calls them.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  addListener: () => undefined,
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  removeListener: () => undefined,
  dispatchEvent: () => false,
})

// jsdom has no layout, so scrolling does nothing. Layout scrolls to the top on each page change.
window.scrollTo = () => undefined

// jsdom does not implement <dialog>'s modal methods. A minimal stand-in is
// enough for tests: they only need `open` to flip and `close` to fire.
if (typeof HTMLDialogElement.prototype.showModal !== 'function') {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true
  }
}
if (typeof HTMLDialogElement.prototype.close !== 'function') {
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
}
