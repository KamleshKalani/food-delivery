import { describe, expect, it } from 'vitest'
import { cuisinePhoto, cuisinesOf } from './cuisines'

describe('cuisine helpers', () => {
  it('matches a photo by keyword, case-insensitively', () => {
    expect(cuisinePhoto('Fast Food')).toContain('1568901346375')
    expect(cuisinePhoto('Pakistani BBQ')).toContain('1599487488170') // bbq is listed before pakistani
    expect(cuisinePhoto('CAFE')).toContain('1544787219')
  })

  it('falls back to a generic photo', () => {
    expect(cuisinePhoto('Martian')).toContain('1504674900247')
    expect(cuisinePhoto(null)).toContain('1504674900247')
  })

  it('lists unique cuisines, most common first', () => {
    const list = [{ cuisineType: 'BBQ' }, { cuisineType: 'Cafe' }, { cuisineType: ' BBQ ' }, { cuisineType: null }, { cuisineType: 'Asian' }]
    expect(cuisinesOf(list)).toEqual(['BBQ', 'Asian', 'Cafe'])
  })
})
