import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AUTH_STORAGE_KEY } from '../api/client'
import { favouriteApi } from '../api/services'
import RestaurantCard from '../components/RestaurantCard'
import { AuthProvider } from './AuthContext'
import { FavouritesProvider } from './FavouritesContext'
import { ToastProvider } from './ToastContext'

vi.mock('../api/services', () => ({
  authApi: {},
  favouriteApi: { ids: vi.fn(), add: vi.fn(), remove: vi.fn() },
}))

const GRILL = {
  id: 1, name: 'Karachi Grill', cuisineType: 'BBQ', open: true, imageUrl: null, address: { city: 'Karachi' },
  deliveryMinutes: 40, deliveryFee: 150, minimumOrder: 800, averageRating: 4.5, ratingCount: 12,
}

function renderCard(user) {
  localStorage.clear()
  if (user) localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ token: 't', user }))
  return render(
    <AuthProvider><ToastProvider><FavouritesProvider>
      <MemoryRouter><RestaurantCard restaurant={GRILL} /></MemoryRouter>
    </FavouritesProvider></ToastProvider></AuthProvider>,
  )
}

const CUSTOMER = { id: 2, fullName: 'Ali Khan', role: 'CUSTOMER' }

describe('favourites', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(favouriteApi.ids).mockResolvedValue([])
    vi.mocked(favouriteApi.add).mockResolvedValue(undefined)
    vi.mocked(favouriteApi.remove).mockResolvedValue(undefined)
  })

  it('shows real rating and delivery details on the card', () => {
    renderCard(null)
    expect(screen.getByLabelText('Rated 4.5 out of 5 from 12 reviews')).toBeInTheDocument()
    expect(screen.getByText(/40 min/)).toBeInTheDocument()
    expect(screen.getByText(/Rs 150 delivery/)).toBeInTheDocument()
  })

  it('hides the heart for guests', () => {
    renderCard(null)
    expect(screen.queryByRole('button', { name: /favourites/ })).not.toBeInTheDocument()
    expect(favouriteApi.ids).not.toHaveBeenCalled()
  })

  it('saves and removes a favourite for customers', async () => {
    const user = userEvent.setup()
    renderCard(CUSTOMER)
    await waitFor(() => expect(favouriteApi.ids).toHaveBeenCalled())

    await user.click(screen.getByRole('button', { name: 'Save Karachi Grill to favourites' }))
    expect(favouriteApi.add).toHaveBeenCalledWith(1)
    const saved = screen.getByRole('button', { name: 'Remove Karachi Grill from favourites' })
    expect(saved).toHaveAttribute('aria-pressed', 'true')

    await user.click(saved)
    expect(favouriteApi.remove).toHaveBeenCalledWith(1)
    expect(screen.getByRole('button', { name: 'Save Karachi Grill to favourites' })).toBeInTheDocument()
  })

  it('puts the heart back when the server refuses', async () => {
    vi.mocked(favouriteApi.ids).mockResolvedValue([1])
    vi.mocked(favouriteApi.remove).mockRejectedValue({ response: { status: 500, data: { message: 'Server down' } } })
    const user = userEvent.setup()
    renderCard(CUSTOMER)

    await user.click(await screen.findByRole('button', { name: 'Remove Karachi Grill from favourites' }))
    expect(await screen.findByRole('button', { name: 'Remove Karachi Grill from favourites' })).toBeInTheDocument()
    expect(await screen.findByText('Server down')).toBeInTheDocument()
  })
})
