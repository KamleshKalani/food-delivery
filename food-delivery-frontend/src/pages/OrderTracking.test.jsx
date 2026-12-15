import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { orderApi } from '../api/services'
import { ToastProvider } from '../context/ToastContext'
import OrderTracking from './OrderTracking'

vi.mock('../api/services', () => ({
  orderApi: { get: vi.fn(), cancel: vi.fn(), review: vi.fn() },
  paymentApi: { startCheckout: vi.fn(), confirm: vi.fn() },
}))

// The real LiveContext opens a WebSocket; here tests push events by hand.
let liveHandler
vi.mock('../context/LiveContext', () => ({
  useLive: () => ({ connected: true }),
  useLiveOrders: (handler) => { liveHandler = handler },
}))

const at = (m) => `2026-12-13T14:${String(m).padStart(2, '0')}:00Z`

function order(overrides = {}) {
  return {
    id: 42, status: 'PREPARING', restaurantId: 1, restaurantName: 'Karachi Grill', restaurantPhone: '03001234567',
    restaurantImageUrl: null, deliveryAddress: { street: 'House 12', city: 'Karachi', postalCode: null },
    items: [{ foodId: 11, foodName: 'Chicken Tikka', unitPrice: 850, quantity: 2, lineTotal: 1700 }],
    subtotal: 1700, deliveryFee: 0, totalAmount: 1700, estimatedDeliveryMinutes: null, review: null, reviewable: false, paymentMethod: 'CASH_ON_DELIVERY', paymentStatus: 'PENDING', createdAt: at(0),
    timeline: [{ status: 'PLACED', at: at(0) }, { status: 'ACCEPTED', at: at(2) }, { status: 'PREPARING', at: at(5) }],
    ...overrides,
  }
}

function renderPage() {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={['/orders/42']}>
        <Routes><Route path="/orders/:id" element={<OrderTracking />} /></Routes>
      </MemoryRouter>
    </ToastProvider>,
  )
}

describe('OrderTracking', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    liveHandler = null
  })

  it('shows the live stepper, items and how to reach the restaurant', async () => {
    vi.mocked(orderApi.get).mockResolvedValue(order())
    renderPage()

    expect(await screen.findByRole('heading', { name: 'Your food is being prepared' })).toBeInTheDocument()
    expect(orderApi.get).toHaveBeenCalledWith('42')
    const steps = within(screen.getByRole('list', { name: 'Order progress' })).getAllByRole('listitem')
    expect(steps).toHaveLength(5)
    expect(steps[2]).toHaveAttribute('aria-current', 'step')
    expect(steps[3]).toHaveTextContent('Pending')
    expect(screen.getByText('Live updates')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Call 03001234567/ })).toHaveAttribute('href', 'tel:03001234567')
    expect(screen.getByText('Chicken Tikka')).toBeInTheDocument()
    // A restaurant that already accepted cannot be cancelled by the customer
    expect(screen.queryByRole('button', { name: 'Cancel order' })).not.toBeInTheDocument()
  })

  it('moves forward when a live update arrives', async () => {
    vi.mocked(orderApi.get).mockResolvedValue(order())
    renderPage()
    await screen.findByRole('heading', { name: 'Your food is being prepared' })

    act(() => liveHandler({ type: 'ORDER_UPDATED', order: order({
      status: 'OUT_FOR_DELIVERY',
      timeline: [...order().timeline, { status: 'OUT_FOR_DELIVERY', at: at(20) }],
    }) }))
    expect(screen.getByRole('heading', { name: 'Your order is on the way' })).toBeInTheDocument()

    // Events for other orders are ignored
    act(() => liveHandler({ type: 'ORDER_UPDATED', order: order({ id: 7, status: 'DELIVERED' }) }))
    expect(screen.getByRole('heading', { name: 'Your order is on the way' })).toBeInTheDocument()
  })

  it('lets the customer cancel before the restaurant accepts', async () => {
    const placed = order({ status: 'PLACED', timeline: [{ status: 'PLACED', at: at(0) }] })
    vi.mocked(orderApi.get).mockResolvedValue(placed)
    vi.mocked(orderApi.cancel).mockResolvedValue({
      ...placed, status: 'CANCELLED', timeline: [...placed.timeline, { status: 'CANCELLED', at: at(1) }],
    })
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Cancel order' }))
    const dialog = screen.getByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Cancel order' }))

    expect(orderApi.cancel).toHaveBeenCalledWith(42)
    expect(await screen.findByRole('heading', { name: 'This order was cancelled' })).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.queryByText('Live updates')).not.toBeInTheDocument()

    // Stays on the page and offers the restaurant first, since this customer just cancelled.
    const next = within(screen.getByTestId('cancelled-next-steps'))
    expect(next.getByText('You have not been charged for this order.')).toBeInTheDocument()
    const links = next.getAllByRole('link')
    expect(links.map((l) => l.textContent.trim())).toEqual(['Order again from Karachi Grill', 'Browse restaurants'])
    expect(links[0]).toHaveAttribute('href', '/restaurants/1')
    expect(links[1]).toHaveAttribute('href', '/restaurants')
  })

  it('puts browsing first on an order cancelled elsewhere and shows the refund', async () => {
    vi.mocked(orderApi.get).mockResolvedValue(order({
      status: 'CANCELLED', paymentMethod: 'CARD', paymentStatus: 'REFUNDED',
      timeline: [{ status: 'PLACED', at: at(0) }, { status: 'CANCELLED', at: at(1) }],
    }))
    renderPage()
    const next = within(await screen.findByTestId('cancelled-next-steps'))
    expect(next.getByText('A refund of Rs 1,700 has been issued to your card.')).toBeInTheDocument()
    expect(next.getAllByRole('link').map((l) => l.textContent.trim())).toEqual(['Browse restaurants', 'Order again from Karachi Grill'])
  })

  it('asks for payment instead of showing the stepper while a card payment is pending', async () => {
    vi.mocked(orderApi.get).mockResolvedValue(order({
      status: 'PENDING_PAYMENT', paymentMethod: 'CARD', timeline: [{ status: 'PENDING_PAYMENT', at: at(0) }],
    }))
    renderPage()
    expect(await screen.findByRole('heading', { name: 'Waiting for your card payment' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Pay Rs 1,700/ })).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Order progress' })).not.toBeInTheDocument()
  })

  it('shows the delivery fee and the estimated arrival', async () => {
    vi.mocked(orderApi.get).mockResolvedValue(order({ subtotal: 1700, deliveryFee: 150, totalAmount: 1850, estimatedDeliveryMinutes: 40 }))
    renderPage()
    expect(await screen.findByText(/Estimated arrival around/)).toBeInTheDocument()
    expect(screen.getByText('Rs 150')).toBeInTheDocument()
    expect(screen.getByText('Rs 1,850')).toBeInTheDocument()
  })

  it('lets the customer rate a delivered order once', async () => {
    const delivered = order({ status: 'DELIVERED', reviewable: true })
    vi.mocked(orderApi.get).mockResolvedValue(delivered)
    vi.mocked(orderApi.review).mockResolvedValue({
      ...delivered, reviewable: false, review: { rating: 4, comment: 'Great', createdAt: at(30) },
    })
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Submit rating' }))
    expect(screen.getByText('Choose a rating from 1 to 5 stars.')).toBeInTheDocument()
    expect(orderApi.review).not.toHaveBeenCalled()

    await user.click(screen.getByRole('radio', { name: '4 stars' }))
    await user.type(screen.getByLabelText(/Comment/), 'Great')
    await user.click(screen.getByRole('button', { name: 'Submit rating' }))

    expect(orderApi.review).toHaveBeenCalledWith(42, 4, 'Great')
    expect(await screen.findByRole('heading', { name: 'Your rating' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '4 out of 5 stars' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Submit rating' })).not.toBeInTheDocument()
  })
})
