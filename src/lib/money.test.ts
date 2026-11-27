import { describe, expect, it } from 'vitest'
import { formatBasisPoints, formatPaise, parseAmount, parsePercent, parseShareAmount } from './money'

describe('formatPaise', () => {
  it.each([
    [0, '₹0.00'],
    [5, '₹0.05'],
    [1250, '₹12.50'],
    [99_900, '₹999.00'],
    [125_050, '₹1,250.50'],
    [10_000_000, '₹1,00,000.00'],
    [100_000_000, '₹10,00,000.00'],
    [1_234_567_890, '₹1,23,45,678.90'],
    [-369_578, '-₹3,695.78'],
  ])('formats %i paise as %s', (paise, expected) => {
    expect(formatPaise(paise)).toBe(expected)
  })
})

describe('parseAmount', () => {
  it.each([
    ['1250.50', 125_050],
    ['1250.5', 125_050],
    ['1250', 125_000],
    ['  99.99 ', 9_999],
    ['1,250.50', 125_050],
    ['.5', 50],
    ['0.01', 1],
    ['1000000', 100_000_000],
    ['0.1', 10],
  ])('reads %j as %i paise', (input, paise) => {
    expect(parseAmount(input)).toEqual({ ok: true, value: paise })
  })

  it('avoids floating point errors (0.1 + 0.2 style inputs)', () => {
    expect(parseAmount('1.15')).toEqual({ ok: true, value: 115 })
    expect(parseAmount('4.35')).toEqual({ ok: true, value: 435 })
  })

  it.each([
    ['', 'Amount is required'],
    ['   ', 'Amount is required'],
    ['-5', 'Amount must be more than ₹0'],
    ['-0.5', 'Amount must be more than ₹0'],
    ['0', 'Amount must be more than ₹0'],
    ['0.00', 'Amount must be more than ₹0'],
    ['12.345', 'Use at most 2 decimals'],
    ['1000000.01', 'Amount must be at most ₹10,00,000.00'],
    ['abc', 'Enter an amount in rupees, like 1250.50'],
    ['12a', 'Enter an amount in rupees, like 1250.50'],
    ['1e5', 'Enter an amount in rupees, like 1250.50'],
    ['.', 'Enter an amount in rupees, like 1250.50'],
    ['-', 'Enter an amount in rupees, like 1250.50'],
  ])('rejects %j with %j', (input, error) => {
    expect(parseAmount(input)).toEqual({ ok: false, error })
  })
})

describe('parseShareAmount', () => {
  it('treats an empty share as ₹0 and allows ₹0', () => {
    expect(parseShareAmount('')).toEqual({ ok: true, value: 0 })
    expect(parseShareAmount('0')).toEqual({ ok: true, value: 0 })
  })

  it('rejects negatives and too many decimals', () => {
    expect(parseShareAmount('-1')).toEqual({ ok: false, error: 'Must be ₹0 or more' })
    expect(parseShareAmount('1.001')).toEqual({ ok: false, error: 'Use at most 2 decimals' })
  })
})

describe('parsePercent', () => {
  it('reads percentages as basis points', () => {
    expect(parsePercent('33.33')).toEqual({ ok: true, value: 3333 })
    expect(parsePercent('100')).toEqual({ ok: true, value: 10_000 })
    expect(parsePercent('')).toEqual({ ok: true, value: 0 })
  })

  it('rejects values outside 0–100 and more than 2 decimals', () => {
    expect(parsePercent('100.01')).toEqual({ ok: false, error: 'Must be between 0 and 100' })
    expect(parsePercent('-1')).toEqual({ ok: false, error: 'Must be between 0 and 100' })
    expect(parsePercent('33.333')).toEqual({ ok: false, error: 'Use at most 2 decimals' })
  })

  it('formats basis points back to a percentage', () => {
    expect(formatBasisPoints(1250)).toBe('12.5%')
    expect(formatBasisPoints(3333)).toBe('33.33%')
  })
})
