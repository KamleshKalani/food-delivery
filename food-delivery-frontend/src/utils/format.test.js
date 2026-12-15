import { describe, expect, it } from 'vitest'
import { deliveryFeeLabel, formatPrice, formatRating, formatTime } from './format'

describe('formatPrice', () => {
  it('formats rupees with thousands separators', () => {
    expect(formatPrice(2550)).toBe('Rs 2,550')
    expect(formatPrice('1450.00')).toBe('Rs 1,450')
  })

  it('keeps paisa when present', () => {
    expect(formatPrice(250.5)).toBe('Rs 250.5')
  })

  it('treats missing values as zero', () => {
    expect(formatPrice(null)).toBe('Rs 0')
  })
})

describe('formatTime', () => {
  it('shows hours and minutes, and nothing for a missing time', () => {
    expect(formatTime('2026-12-13T14:05:00')).toMatch(/2:05|14:05/)
    expect(formatTime(null)).toBe('')
  })
})

describe('delivery and rating labels', () => {
  it('says free delivery for a zero or missing fee', () => {
    expect(deliveryFeeLabel(0)).toBe('Free delivery')
    expect(deliveryFeeLabel(null)).toBe('Free delivery')
    expect(deliveryFeeLabel('150.00')).toBe('Rs 150 delivery')
  })

  it('shows one decimal, or null without reviews', () => {
    expect(formatRating(4.5)).toBe('4.5')
    expect(formatRating(4)).toBe('4.0')
    expect(formatRating(null)).toBeNull()
  })
})
