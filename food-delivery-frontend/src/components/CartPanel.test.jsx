import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import CartPanel from './CartPanel'

const GRILL = { id: 1, name: 'Karachi Grill', open: true }
const CUSTOMER = { id: 2, role: 'CUSTOMER' }

function cart(overrides = {}) {
  return {
    restaurantId: 1, restaurantName: 'Karachi Grill', totalQuantity: 1,
    items: [{ id: 5, foodId: 11, foodName: 'Chicken Tikka', imageUrl: null, unitPrice: 600, quantity: 1, lineTotal: 600, available: true }],
    subtotal: 600, deliveryFee: 150, smallOrderFee: 200, total: 950, minimumOrder: 800, amountToMinimum: 200, deliveryMinutes: 40,
    ...overrides,
  }
}

function renderPanel(c) {
  const actions = { cart: c, isBusy: () => false, increase: vi.fn(), decrease: vi.fn(), removeItem: vi.fn(), onClearRequest: vi.fn() }
  return render(<MemoryRouter><CartPanel restaurant={GRILL} user={CUSTOMER} actions={actions} /></MemoryRouter>)
}

describe('CartPanel', () => {
  it('charges the shortfall as a small order fee instead of blocking checkout', () => {
    renderPanel(cart())
    expect(screen.getByText('Small order fee')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Orders under Rs 800 have a small order fee of Rs 200. Add Rs 200 more of food and it is removed.')
    expect(screen.getByRole('link', { name: /Proceed to checkout/ })).toHaveAttribute('href', '/cart')
    expect(screen.getByText('Rs 150')).toBeInTheDocument() // delivery fee
    expect(screen.getByText('Rs 950')).toBeInTheDocument() // total includes the small order fee
    expect(screen.getByText(/Delivery in about 40 min/)).toBeInTheDocument()
  })

  it('has no small order fee once the minimum is reached and shows free delivery', () => {
    renderPanel(cart({ subtotal: 1200, deliveryFee: 0, smallOrderFee: 0, total: 1200, amountToMinimum: 0, quantity: 2 }))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.queryByText('Small order fee')).not.toBeInTheDocument()
    expect(screen.getByText('Free')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Proceed to checkout/ })).toHaveAttribute('href', '/cart')
  })
})
