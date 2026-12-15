import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { restaurantApi } from '../api/services'
import Restaurants from './Restaurants'

vi.mock('../api/services', () => ({ restaurantApi: { search: vi.fn(), filters: vi.fn() } }))

const restaurant = (id, name, cuisineType, open = true) =>
  ({ id, name, cuisineType, open, address: { city: 'Karachi' }, imageUrl: null, description: null })

function LocationProbe() {
  return <div data-testid="location">{useLocation().search}</div>
}

function renderAt(url) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes><Route path="/restaurants" element={<><Restaurants /><LocationProbe /></>} /></Routes>
    </MemoryRouter>,
  )
}

describe('Restaurants page', () => {
  beforeEach(() => {
    vi.mocked(restaurantApi.filters).mockResolvedValue({
      cuisines: [{ name: 'BBQ', count: 2 }, { name: 'Cafe', count: 1 }], cities: [{ name: 'Karachi', count: 3 }], openNow: 2, total: 3,
      freeDelivery: 1, fastestDeliveryMinutes: 20,
    })
    vi.mocked(restaurantApi.search).mockResolvedValue({
      content: [restaurant(1, 'Karachi Grill', 'BBQ'), restaurant(2, 'Tikka House', 'BBQ', false)],
      page: 0, size: 9, totalElements: 2, totalPages: 1,
    })
  })

  it('sends the URL filters to the API and shows the results', async () => {
    renderAt('/restaurants?cuisine=BBQ&open=1&page=1')
    expect(await screen.findByText('Karachi Grill')).toBeInTheDocument()
    expect(screen.getByText('2 results')).toBeInTheDocument()
    expect(restaurantApi.search).toHaveBeenCalledWith(expect.objectContaining({ cuisine: ['BBQ'], openNow: true, page: 0, size: 9 }))
    expect(screen.getByRole('button', { name: 'Remove filter BBQ' })).toBeInTheDocument()
  })

  it('updates the URL when a cuisine is ticked and when a chip is removed', async () => {
    const user = userEvent.setup()
    renderAt('/restaurants')
    await user.click(await screen.findByRole('checkbox', { name: /Cafe/ }))
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('?cuisine=Cafe'))

    await user.click(screen.getByRole('button', { name: 'Remove filter Cafe' }))
    await waitFor(() => expect(screen.getByTestId('location')).toBeEmptyDOMElement())
  })

  it('shows an empty state with a way to clear filters', async () => {
    vi.mocked(restaurantApi.search).mockResolvedValue({ content: [], page: 0, size: 9, totalElements: 0, totalPages: 0 })
    const user = userEvent.setup()
    renderAt('/restaurants?city=Nowhere')
    expect(await screen.findByText('No restaurants match these filters')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear all filters' }))
    await waitFor(() => expect(screen.getByTestId('location')).toBeEmptyDOMElement())
  })

  it('banner shows real facts and the fastest-delivery button sorts open restaurants by time', async () => {
    const user = userEvent.setup()
    renderAt('/restaurants')
    expect(await screen.findByText('2 open now')).toBeInTheDocument()
    expect(screen.getByText('From 20 min')).toBeInTheDocument()
    expect(screen.getByText('1 with free delivery')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'See fastest delivery' }))
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('open=1'))
    expect(screen.getByTestId('location')).toHaveTextContent('sort=delivery_time')
    // Already sorted by time: the button has done its job and goes away
    expect(screen.queryByRole('button', { name: 'See fastest delivery' })).not.toBeInTheDocument()
  })

  it('hides facts that do not apply', async () => {
    vi.mocked(restaurantApi.filters).mockResolvedValue({
      cuisines: [], cities: [{ name: 'Karachi', count: 1 }], openNow: 0, total: 1, freeDelivery: 0, fastestDeliveryMinutes: null,
    })
    renderAt('/restaurants')
    expect(await screen.findByText('0 open now')).toBeInTheDocument()
    expect(screen.queryByText(/From .* min/)).not.toBeInTheDocument()
    expect(screen.queryByText(/with free delivery/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'See fastest delivery' })).not.toBeInTheDocument()
  })
})
