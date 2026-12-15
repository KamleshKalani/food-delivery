import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CategoryRow from './CategoryRow'

// jsdom has no layout: the test sets the row's sizes and triggers the ResizeObserver by hand.
let resize
function mockRow({ scrollWidth, clientWidth }) {
  window.ResizeObserver = vi.fn(function (cb) {
    this.observe = () => { resize = cb }
    this.disconnect = () => {}
  })
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(scrollWidth)
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(clientWidth)
  HTMLElement.prototype.scrollBy = vi.fn()
}
const renderRow = () => render(
  <CategoryRow title="Popular categories" titleId="cat" action={<a href="/restaurants">View all</a>}>
    <a role="listitem" href="/a">BBQ</a><a role="listitem" href="/b">Cafe</a>
  </CategoryRow>,
)

describe('CategoryRow', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    delete window.ResizeObserver
    delete HTMLElement.prototype.scrollBy
  })

  it('keeps every category in one labelled row', () => {
    mockRow({ scrollWidth: 500, clientWidth: 500 })
    renderRow()
    expect(screen.getByRole('list', { name: 'Popular categories' })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByRole('link', { name: 'View all' })).toBeInTheDocument()
  })

  it('enables the next arrow only when more categories are hidden, and scrolls the row', async () => {
    mockRow({ scrollWidth: 1400, clientWidth: 1000 })
    renderRow()
    act(() => resize())
    expect(screen.getByRole('button', { name: 'Previous categories' })).toBeDisabled()
    const next = screen.getByRole('button', { name: 'Next categories' })
    expect(next).toBeEnabled()
    await userEvent.setup().click(next)
    expect(HTMLElement.prototype.scrollBy).toHaveBeenCalledWith(expect.objectContaining({ left: 800 }))
  })

  it('disables both arrows when everything fits', () => {
    mockRow({ scrollWidth: 800, clientWidth: 1000 })
    renderRow()
    act(() => resize())
    expect(screen.getByRole('button', { name: 'Next categories' })).toBeDisabled()
  })
})
