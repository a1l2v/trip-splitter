import { describe, expect, it } from 'vitest'
import {
  addDays,
  addMonths,
  compareMonths,
  formatDate,
  formatDateRange,
  formatDayHeading,
  formatLongDate,
  formatMonth,
  isValidISODate,
  monthOf,
  monthWeeks,
  todayISO,
  weekdayIndex,
} from './date'

describe('date helpers', () => {
  it('formats dates', () => {
    expect(formatDate('2026-03-12')).toBe('12 Mar 2026')
    expect(formatLongDate('2026-01-10')).toBe('10 January 2026')
    expect(formatMonth({ year: 2026, month: 11 })).toBe('December 2026')
  })

  it('reads today in local time and checks real dates', () => {
    expect(todayISO(new Date(2026, 2, 5))).toBe('2026-03-05')
    expect(isValidISODate('2024-02-29')).toBe(true)
    expect(isValidISODate('2026-02-29')).toBe(false)
  })

  it('moves across month and year boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31')
    expect(addMonths({ year: 2026, month: 0 }, -1)).toEqual({ year: 2025, month: 11 })
    expect(addMonths({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 })
    expect(monthOf('2026-03-12')).toEqual({ year: 2026, month: 2 })
    expect(compareMonths({ year: 2026, month: 2 }, { year: 2026, month: 3 })).toBe(-1)
    expect(compareMonths({ year: 2027, month: 0 }, { year: 2026, month: 11 })).toBe(1)
  })

  it('lays out a month in Monday-first weeks', () => {
    // 1 March 2026 is a Sunday.
    expect(weekdayIndex('2026-03-01')).toBe(6)
    const weeks = monthWeeks({ year: 2026, month: 2 })
    expect(weeks[0]).toEqual([null, null, null, null, null, null, '2026-03-01'])
    expect(weeks.every((week) => week.length === 7)).toBe(true)
    expect(weeks.flat().filter((day) => day !== null)).toHaveLength(31)
    expect(weeks.at(-1)?.at(1)).toBe('2026-03-31')
  })
})

describe('formatDateRange', () => {
  it('writes the shared month and year once', () => {
    expect(formatDateRange('2026-03-12', '2026-03-15')).toBe('12 – 15 Mar 2026')
    expect(formatDateRange('2026-02-28', '2026-03-03')).toBe('28 Feb – 3 Mar 2026')
    expect(formatDateRange('2025-12-30', '2026-01-02')).toBe('30 Dec 2025 – 2 Jan 2026')
  })

  it('shows one date when the range is a single day', () => {
    expect(formatDateRange('2026-03-12', '2026-03-12')).toBe('12 Mar 2026')
  })
})

describe('formatDayHeading', () => {
  it('starts with the weekday', () => {
    expect(formatDayHeading('2026-03-14')).toBe('Sat, 14 Mar 2026')
    expect(formatDayHeading('2026-03-16')).toBe('Mon, 16 Mar 2026')
  })
})
