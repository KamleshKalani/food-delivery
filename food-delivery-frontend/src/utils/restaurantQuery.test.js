import { describe, expect, it } from 'vitest'
import { activeFilterCount, pageList, readQuery, toApiParams, writeQuery } from './restaurantQuery'

describe('restaurant query helpers', () => {
  it('reads filters from the URL with safe defaults', () => {
    const q = readQuery(new URLSearchParams('q=%20biryani%20&cuisine=BBQ&cuisine=BBQ&cuisine=Cafe&city=Karachi&open=1&sort=name&page=2'))
    expect(q).toEqual({ q: 'biryani', cuisines: ['BBQ', 'Cafe'], city: 'Karachi', openNow: true, sort: 'name', page: 2 })

    expect(readQuery(new URLSearchParams('sort=price&page=-4&open=yes'))).toMatchObject({ sort: 'recommended', page: 1, openNow: false })
  })

  it('writes only the values that differ from the defaults', () => {
    expect(writeQuery({ q: '', cuisines: [], city: '', openNow: false, sort: 'recommended', page: 1 }).toString()).toBe('')
    expect(writeQuery({ q: 'tikka', cuisines: ['BBQ', 'Cafe'], city: 'Lahore', openNow: true, sort: 'name', page: 3 }).toString())
      .toBe('q=tikka&cuisine=BBQ&cuisine=Cafe&city=Lahore&open=1&sort=name&page=3')
  })

  it('converts the 1-based URL page to the 0-based API page', () => {
    const params = toApiParams(readQuery(new URLSearchParams('page=3&cuisine=BBQ')), 9)
    expect(params).toMatchObject({ page: 2, size: 9, cuisine: ['BBQ'], sort: 'recommended' })
  })

  it('counts active filters but not sort or page', () => {
    expect(activeFilterCount(readQuery(new URLSearchParams('sort=name&page=2')))).toBe(0)
    expect(activeFilterCount(readQuery(new URLSearchParams('q=x&cuisine=a&cuisine=b&city=c&open=1')))).toBe(5)
  })

  it('builds a short page list with gaps', () => {
    expect(pageList(1, 5)).toEqual([1, 2, 3, 4, 5])
    expect(pageList(5, 10)).toEqual([1, null, 4, 5, 6, null, 10])
    expect(pageList(1, 10)).toEqual([1, 2, null, 10])
  })
})
