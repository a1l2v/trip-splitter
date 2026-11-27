import { render, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RollingNumber } from './RollingNumber'

/** The characters the odometer is drawing right now, read from its data attributes. */
function drawn(container: HTMLElement): string {
  return [...container.querySelectorAll<HTMLElement>('[data-digit], [data-char]')]
    .map((element) => element.dataset.digit ?? element.dataset.char ?? '')
    .join('')
}

describe('RollingNumber', () => {
  it('has the plain value as its text, so screen readers and tests read it once', () => {
    const { container } = render(<RollingNumber id="text" value="₹42,249.99" />)
    expect(container).toHaveTextContent(/^₹42,249\.99$/)
    expect(drawn(container)).toBe('₹42,249.99')
  })

  it('rolls the digits to a new value', async () => {
    const { container, rerender } = render(<RollingNumber id="rerender" value="₹1,000.00" />)
    rerender(<RollingNumber id="rerender" value="₹999.50" />)
    // The text is right straight away; the drawing catches up a frame later.
    expect(container).toHaveTextContent(/^₹999\.50$/)
    await waitFor(() => {
      expect(drawn(container)).toBe('₹999.50')
    })
  })

  it('starts from the value it showed last time, then rolls to the new one', async () => {
    const first = render(<RollingNumber id="remembered" value="100" />)
    first.unmount()

    const { container } = render(<RollingNumber id="remembered" value="250" />)
    expect(drawn(container)).toBe('100')
    expect(container).toHaveTextContent(/^250$/)
    await waitFor(() => {
      expect(drawn(container)).toBe('250')
    })
  })
})
