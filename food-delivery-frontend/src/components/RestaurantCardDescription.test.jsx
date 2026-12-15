import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import RestaurantCard from './RestaurantCard'

const restaurant = {
  id: 10, name: 'Napoli Slice', description: 'Hand-stretched pizza and pasta made to order.', cuisineType: 'Italian',
  address: { city: 'Islamabad' }, open: true, deliveryMinutes: 35, deliveryFee: 200, averageRating: null, ratingCount: 0,
}

// jsdom has no layout, so the test controls what ResizeObserver reports and how tall the text is.
let observed
function mockLayout(scrollHeight, clientHeight) {
  window.ResizeObserver = vi.fn(function (cb) {
    this.observe = () => { observed = cb }
    this.disconnect = () => {}
  })
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(scrollHeight)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(clientHeight)
}
const renderCard = () => render(<MemoryRouter><RestaurantCard restaurant={restaurant} /></MemoryRouter>)

describe('RestaurantCard description', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    delete window.ResizeObserver
  })

  it('offers the full text on hover when the line is cut off', () => {
    mockLayout(40, 20)
    renderCard()
    act(() => observed())
    expect(screen.getByTestId('description-full')).toHaveTextContent(restaurant.description)
  })

  it('adds nothing when the description fits', () => {
    mockLayout(20, 20)
    renderCard()
    act(() => observed())
    expect(screen.queryByTestId('description-full')).not.toBeInTheDocument()
  })
})
