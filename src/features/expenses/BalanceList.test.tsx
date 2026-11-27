import { render, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { MemberBalance } from '../../lib/balances'
import type { Member } from '../../types'
import { BalanceList } from './BalanceList'

const asha: Member = { id: 'pulse-asha', name: 'Asha' }
const ben: Member = { id: 'pulse-ben', name: 'Ben' }

/** Only the balance matters to the list; paid and share are made to agree with it. */
function owing(member: Member, balance: number): MemberBalance {
  return { member, paid: Math.max(balance, 0), share: Math.max(-balance, 0), balance }
}

function pulses(container: HTMLElement) {
  return container.querySelectorAll('li > [aria-hidden="true"]:first-child:empty').length
}

describe('BalanceList', () => {
  it('pulses a card once when its status changes, not on first show', async () => {
    const { container, rerender } = render(<BalanceList balances={[owing(asha, 500), owing(ben, -500)]} />)
    expect(pulses(container)).toBe(0)

    // Asha goes from "gets back" to "owes"; Ben from "owes" to "settled up".
    rerender(<BalanceList balances={[owing(asha, -200), owing(ben, 0)]} />)
    await waitFor(() => {
      expect(pulses(container)).toBe(2)
    })
    expect(container).toHaveTextContent('Ashaowes ₹2.00')
    expect(container).toHaveTextContent('Bensettled up')
  })
})
