import { act, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AUTH_STORAGE_KEY } from '../api/client'
import { cartApi } from '../api/services'
import { AuthProvider } from './AuthContext'
import { CartProvider, useCart } from './CartContext'

vi.mock('../api/services', () => ({ authApi: {}, cartApi: { get: vi.fn() } }))

const ALI = { id: 2, fullName: 'Ali Khan', role: 'CUSTOMER' }
const HINA = { id: 3, fullName: 'Hina Customer', role: 'CUSTOMER' }
const cartOf = (name, qty) => ({ restaurantName: name, items: [{ id: qty }], totalQuantity: qty })

function CartBadge() {
  const { cart } = useCart()
  return <p>{cart.restaurantName ?? 'empty'} {cart.totalQuantity ?? 0}</p>
}

describe('CartContext', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  it('loads the new account cart when another customer logs in', async () => {
    let resolveHina
    vi.mocked(cartApi.get)
      .mockResolvedValueOnce(cartOf('Lahore Tikka House', 3))
      .mockReturnValueOnce(new Promise((r) => { resolveHina = r }))
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ token: 'token-a', user: ALI }))
    render(<AuthProvider><CartProvider><CartBadge /></CartProvider></AuthProvider>)
    expect(await screen.findByText('Lahore Tikka House 3')).toBeInTheDocument()

    act(() => {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ token: 'token-b', user: HINA }))
      window.dispatchEvent(new StorageEvent('storage', { key: AUTH_STORAGE_KEY }))
    })
    // Ali's cart is hidden at once, before Hina's cart arrives
    expect(screen.getByText('empty 0')).toBeInTheDocument()
    await act(async () => resolveHina(cartOf('Chai Adda', 1)))
    await waitFor(() => expect(screen.getByText('Chai Adda 1')).toBeInTheDocument())
    expect(cartApi.get).toHaveBeenCalledTimes(2)
  })
})
