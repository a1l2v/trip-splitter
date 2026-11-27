import { describe, expect, it } from 'vitest'
import type { MemberBalance } from './balances'
import { settleUp } from './settle'

function balance(name: string, paise: number): MemberBalance {
  return {
    member: { id: name.toLowerCase(), name },
    paid: Math.max(paise, 0),
    share: Math.max(-paise, 0),
    balance: paise,
  }
}

function describePayments(balances: MemberBalance[]) {
  return settleUp(balances).map(({ from, to, amount }) => `${from.name} -> ${to.name} ${String(amount)}`)
}

describe('settleUp', () => {
  it('has the biggest debtor pay the biggest creditor first', () => {
    expect(
      describePayments([
        balance('Aarav', 1_855_420),
        balance('Diya', -369_578),
        balance('Kabir', 55_408),
        balance('Meera', -811_250),
        balance('Rohan', -730_000),
      ]),
    ).toEqual(['Meera -> Aarav 811250', 'Rohan -> Aarav 730000', 'Diya -> Aarav 314170', 'Diya -> Kabir 55408'])
  })

  it('leaves everyone at zero, in at most people minus one payments', () => {
    const balances = [balance('A', 500), balance('B', 300), balance('C', -450), balance('D', -350)]
    const payments = settleUp(balances)
    expect(payments.length).toBeLessThanOrEqual(balances.length - 1)
    const net = new Map(balances.map((b) => [b.member.id, b.balance]))
    for (const { from, to, amount } of payments) {
      net.set(from.id, (net.get(from.id) ?? 0) + amount)
      net.set(to.id, (net.get(to.id) ?? 0) - amount)
    }
    expect([...net.values()].every((value) => value === 0)).toBe(true)
  })

  it('needs no payments when everyone is settled', () => {
    expect(settleUp([balance('A', 0), balance('B', 0)])).toEqual([])
  })
})
