import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AUTH_STORAGE_KEY } from '../api/client'
import { cartApi, restaurantApi } from '../api/services'
import { AuthProvider } from '../context/AuthContext'
import { CartProvider } from '../context/CartContext'
import { ToastProvider } from '../context/ToastContext'
import RestaurantPage from './RestaurantPage'

vi.mock('../api/services', () => ({
  authApi: {},
  restaurantApi: { menu: vi.fn() },
  cartApi: { get: vi.fn(), add: vi.fn(), update: vi.fn(), remove: vi.fn(), clear: vi.fn() },
}))

const GRILL = { id: 1, ownerId: 9, name: 'Karachi Grill', cuisineType: 'BBQ', open: true, imageUrl: null, description: 'Charcoal BBQ', address: { street: 'Tariq Road', city: 'Karachi' }, phone: '03001234567' }
const TIKKA = { id: 11, name: 'Chicken Tikka', price: 850, description: '4 pieces', vegetarian: false, imageUrl: null }
const DAAL = { id: 12, name: 'Daal Mash', price: 520, description: null, vegetarian: true, imageUrl: null }
const EMPTY = { restaurantId: null, restaurantName: null, items: [], totalQuantity: 0, total: 0 }

// A tiny in-memory cart that behaves like the API.
let cart
function cartWith(restaurant, lines) {
  const items = lines.map(([food, quantity], i) => ({
    id: 100 + i, foodId: food.id, foodName: food.name, imageUrl: null, unitPrice: food.price,
    quantity, lineTotal: food.price * quantity, available: true,
  }))
  return {
    restaurantId: restaurant.id, restaurantName: restaurant.name, items,
    totalQuantity: items.reduce((n, i) => n + i.quantity, 0), total: items.reduce((n, i) => n + i.lineTotal, 0),
  }
}

function renderPage(user = { id: 2, fullName: 'Ali Khan', role: 'CUSTOMER' }) {
  if (user) localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ token: 't', user }))
  return render(
    <AuthProvider><ToastProvider><CartProvider>
      <MemoryRouter initialEntries={['/restaurants/1']}>
        <Routes><Route path="/restaurants/:id" element={<RestaurantPage />} /></Routes>
      </MemoryRouter>
    </CartProvider></ToastProvider></AuthProvider>,
  )
}

describe('RestaurantPage', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
    cart = EMPTY
    vi.mocked(restaurantApi.menu).mockResolvedValue({
      restaurant: GRILL,
      sections: [{ categoryId: 1, name: 'BBQ', foods: [TIKKA] }, { categoryId: null, name: 'Other', foods: [DAAL] }],
    })
    vi.mocked(cartApi.get).mockImplementation(async () => cart)
    vi.mocked(cartApi.add).mockImplementation(async (foodId) => {
      cart = cartWith(GRILL, [[foodId === TIKKA.id ? TIKKA : DAAL, 1]])
      return cart
    })
    vi.mocked(cartApi.update).mockImplementation(async (itemId, quantity) => {
      cart = cartWith(GRILL, [[TIKKA, quantity]])
      return cart
    })
    vi.mocked(cartApi.remove).mockImplementation(async () => { cart = EMPTY; return cart })
    vi.mocked(cartApi.clear).mockImplementation(async () => { cart = EMPTY })
  })

  it('shows the menu with section tabs and a veg badge', async () => {
    renderPage()
    expect(await screen.findByRole('heading', { name: 'Karachi Grill' })).toBeInTheDocument()
    const tabs = screen.getByRole('navigation', { name: 'Menu sections' })
    expect(within(tabs).getByText('BBQ')).toBeInTheDocument()
    expect(within(tabs).getByText('Other')).toBeInTheDocument()
    expect(screen.getByTitle('Vegetarian')).toBeInTheDocument()
  })

  it('turns Add into a stepper, then counts up and removes at zero', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: 'Add Chicken Tikka to cart' }))
    expect(cartApi.add).toHaveBeenCalledWith(TIKKA.id, 1)

    const increase = await screen.findAllByRole('button', { name: 'Increase Chicken Tikka' })
    await user.click(increase[0])
    expect(cartApi.update).toHaveBeenCalledWith(100, 2)
    expect(await screen.findByText('Your cart')).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Decrease Chicken Tikka' })[0])
    expect(cartApi.update).toHaveBeenLastCalledWith(100, 1)
    await user.click(screen.getAllByRole('button', { name: 'Remove Chicken Tikka' })[0])
    expect(cartApi.remove).toHaveBeenCalledWith(100)
    expect(await screen.findByRole('button', { name: 'Add Chicken Tikka to cart' })).toBeInTheDocument()
  })

  it('asks before replacing a cart from another restaurant', async () => {
    cart = cartWith({ id: 7, name: 'Burger Lab' }, [[{ id: 70, name: 'Smash', price: 890 }, 1]])
    vi.mocked(cartApi.add).mockRejectedValueOnce({ response: { status: 409 } })
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: 'Add Daal Mash to cart' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText('Burger Lab')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Clear cart and add' }))
    expect(cartApi.clear).toHaveBeenCalled()
    expect(cartApi.add).toHaveBeenLastCalledWith(DAAL.id, 1)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('filters dishes with the menu search', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.type(await screen.findByLabelText('Search the menu'), 'daal')
    expect(screen.queryByText('Chicken Tikka')).not.toBeInTheDocument()
    expect(screen.getByText('Daal Mash')).toBeInTheDocument()
  })

  it('asks guests to log in instead of showing Add buttons', async () => {
    renderPage(null)
    expect(await screen.findByRole('link', { name: 'Log in to order' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Log in to add Chicken Tikka' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Add .* to cart/ })).not.toBeInTheDocument()
  })
})
