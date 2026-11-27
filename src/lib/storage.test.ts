import { describe, expect, it } from 'vitest'
import { sampleData } from '../data/sampleData'
import { loadTripData, parseTripData, saveTripData, STORAGE_KEY } from './storage'

function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value)
    },
  }
}

describe('loadTripData', () => {
  it('starts from the sample data when nothing is saved', () => {
    expect(loadTripData(fakeStorage(), sampleData)).toBe(sampleData)
  })

  it('starts from the sample data when storage is unavailable', () => {
    expect(loadTripData(null, sampleData)).toBe(sampleData)
  })

  it('starts from the sample data when the saved text is not JSON', () => {
    expect(loadTripData(fakeStorage({ [STORAGE_KEY]: '{oops' }), sampleData)).toBe(sampleData)
  })

  it('starts from the sample data when the saved data has the wrong shape', () => {
    const broken = { members: sampleData.members, expenses: [{ id: 'e1', amount: 'lots' }] }
    expect(loadTripData(fakeStorage({ [STORAGE_KEY]: JSON.stringify(broken) }), sampleData)).toBe(sampleData)
  })

  it('starts from the sample data when getItem throws', () => {
    const throwing = {
      getItem: () => {
        throw new Error('SecurityError')
      },
    }
    expect(loadTripData(throwing, sampleData)).toBe(sampleData)
  })

  it('reads back what was saved', () => {
    const storage = fakeStorage()
    const trip = { members: sampleData.members, expenses: sampleData.expenses.slice(0, 2) }
    saveTripData(storage, trip)
    expect(loadTripData(storage, sampleData)).toEqual(trip)
  })
})

describe('parseTripData', () => {
  const base = sampleData.expenses[0]

  it('accepts the sample data', () => {
    expect(parseTripData(JSON.parse(JSON.stringify(sampleData)))).toEqual(sampleData)
  })

  it.each([
    ['an unknown category', { category: 'Shopping' }],
    ['a payer who is not a member', { paidBy: 'm99' }],
    ['a fractional amount', { amount: 10.5 }],
    ['a bad date', { date: '12/03/2026' }],
    ['exact shares that do not add up', { amount: 100, split: { type: 'exact', shares: { m1: 60 } } }],
    ['percentages that do not add up to 100', { split: { type: 'percent', shares: { m1: 60 } } }],
    ['an unknown split type', { split: { type: 'weird' } }],
  ])('rejects an expense with %s', (_label, overrides) => {
    const data = { members: sampleData.members, expenses: [{ ...base, ...overrides }] }
    expect(parseTripData(data)).toBeNull()
  })
})
