import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { orderApi, paymentApi } from '../api/services'
import Cart from './Cart'

const refresh = vi.fn()
const toast = { success: vi.fn(), error: vi.fn(), info: vi.fn() }
const CART = {
  restaurantId: 1, restaurantName: 'Lahore Tikka House', totalQuantity: 1,
  items: [{ id: 5, foodId: 11, foodName: 'Chicken Tikka', imageUrl: null, unitPrice: 850, quantity: 1, lineTotal: 850, available: true }],
  subtotal: 850, deliveryFee: 150, smallOrderFee: 0, total: 1000, minimumOrder: 800, amountToMinimum: 0, deliveryMinutes: 40,
}

vi.mock('../api/services', () => ({
  orderApi: { place: vi.fn() },
  paymentApi: { config: vi.fn(), startCheckout: vi.fn() },
}))
vi.mock('../context/CartContext', () => ({ useCart: () => ({ cart: CART, clear: vi.fn(), refresh }) }))
vi.mock('../context/ToastContext', () => ({ useToast: () => toast }))
vi.mock('../hooks/useCartActions', () => ({
  default: () => ({ isBusy: () => false, increase: vi.fn(), decrease: vi.fn(), removeItem: vi.fn() }),
}))

const realLocation = window.location

function renderCart() {
  return render(
    <MemoryRouter initialEntries={['/cart']}>
      <Routes>
        <Route path="/cart" element={<Cart />} />
        <Route path="/orders/:id" element={<p>Order page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

async function fillAddress(user) {
  await user.type(screen.getByLabelText(/Street address/), 'House 12, Street 4')
  await user.clear(screen.getByLabelText(/City/))
  await user.type(screen.getByLabelText(/City/), 'Karachi')
}

describe('Checkout', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    vi.mocked(orderApi.place).mockResolvedValue({ id: 7 })
  })
  afterEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: realLocation })
  })

  it('keeps the checkout on screen while opening the card payment page', async () => {
    const assign = vi.fn()
    Object.defineProperty(window, 'location', { configurable: true, value: { ...realLocation, assign } })
    vi.mocked(paymentApi.config).mockResolvedValue({ cardEnabled: true })
    vi.mocked(paymentApi.startCheckout).mockResolvedValue({ url: 'https://checkout.stripe.test/cs_1' })
    const user = userEvent.setup()
    renderCart()

    await fillAddress(user)
    await user.click(await screen.findByLabelText(/Card \(Stripe\)/))
    await user.click(screen.getByRole('button', { name: /Pay/ }))

    await waitFor(() => expect(assign).toHaveBeenCalledWith('https://checkout.stripe.test/cs_1'))
    expect(refresh).not.toHaveBeenCalled() // the cart would turn into "Your cart is empty"
    expect(screen.getByRole('button', { name: /Opening payment/ })).toBeDisabled()
  })

  it('goes to the order page for cash on delivery, then reloads the cart', async () => {
    vi.mocked(paymentApi.config).mockResolvedValue({ cardEnabled: false })
    const user = userEvent.setup()
    renderCart()

    await fillAddress(user)
    await user.click(screen.getByRole('button', { name: /Place order/ }))

    expect(await screen.findByText('Order page')).toBeInTheDocument()
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(toast.success).toHaveBeenCalledWith('Order #7 placed!')
  })
})
