import { describe, expect, it } from 'vitest'
import { OWNER_ACTIONS, STATUS_HEADLINES, STATUS_LABELS, estimatedArrival, isActiveStatus, trackingSteps, mainDish } from './orderStatus'

// Must match OrderStatus.canMoveTo in the backend (owners never move PENDING_PAYMENT orders).
const BACKEND_OWNER_TRANSITIONS = {
  PENDING_PAYMENT: [],
  PLACED: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['OUT_FOR_DELIVERY'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
}

describe('order status rules', () => {
  it('owner buttons match the backend transitions', () => {
    for (const [status, allowed] of Object.entries(BACKEND_OWNER_TRANSITIONS)) {
      expect(OWNER_ACTIONS[status].map((a) => a.to).sort()).toEqual([...allowed].sort())
    }
  })

  it('every status has a label', () => {
    for (const status of Object.keys(BACKEND_OWNER_TRANSITIONS)) {
      expect(STATUS_LABELS[status]).toBeTruthy()
      expect(STATUS_HEADLINES[status]).toBeTruthy()
    }
  })

  it('delivered and cancelled orders are not active', () => {
    expect(isActiveStatus('PREPARING')).toBe(true)
    expect(isActiveStatus('DELIVERED')).toBe(false)
    expect(isActiveStatus('CANCELLED')).toBe(false)
  })
})

describe('trackingSteps', () => {
  const at = (m) => `2026-12-13T14:${String(m).padStart(2, '0')}:00Z`
  const states = (steps) => steps.map((s) => `${s.status}:${s.state}`)

  it('marks finished, current and upcoming steps with their times', () => {
    const steps = trackingSteps({
      status: 'PREPARING',
      timeline: [{ status: 'PLACED', at: at(0) }, { status: 'ACCEPTED', at: at(2) }, { status: 'PREPARING', at: at(5) }],
    })
    expect(states(steps)).toEqual([
      'PLACED:done', 'ACCEPTED:done', 'PREPARING:current', 'OUT_FOR_DELIVERY:upcoming', 'DELIVERED:upcoming',
    ])
    expect(steps[1].at).toBe(at(2))
    expect(steps[3].at).toBeNull()
  })

  it('a delivered order has every step done', () => {
    const steps = trackingSteps({ status: 'DELIVERED', timeline: [{ status: 'PLACED', at: at(0) }] })
    expect(steps.every((s) => s.state === 'done')).toBe(true)
  })

  it('a cancelled order shows only the steps it reached, then the cancellation', () => {
    const steps = trackingSteps({
      status: 'CANCELLED',
      timeline: [{ status: 'PLACED', at: at(0) }, { status: 'ACCEPTED', at: at(1) }, { status: 'CANCELLED', at: at(3) }],
    })
    expect(states(steps)).toEqual(['PLACED:done', 'ACCEPTED:done', 'CANCELLED:cancelled'])
    expect(steps[2].at).toBe(at(3))
  })

  it('nothing is done while the card payment is pending', () => {
    const steps = trackingSteps({ status: 'PENDING_PAYMENT', timeline: [{ status: 'PENDING_PAYMENT', at: at(0) }] })
    expect(steps.every((s) => s.state === 'upcoming')).toBe(true)
  })
})

describe('estimatedArrival', () => {
  const placed = '2026-12-13T14:00:00Z'
  const base = { createdAt: '2026-12-13T13:59:00Z', estimatedDeliveryMinutes: 40, timeline: [{ status: 'PLACED', at: placed }] }

  it('adds the estimate to the time the restaurant got the order', () => {
    expect(estimatedArrival({ ...base, status: 'PREPARING' }).toISOString()).toBe('2026-12-13T14:40:00.000Z')
  })

  it('promises nothing for unpaid, finished or old orders', () => {
    expect(estimatedArrival({ ...base, status: 'PENDING_PAYMENT' })).toBeNull()
    expect(estimatedArrival({ ...base, status: 'DELIVERED' })).toBeNull()
    expect(estimatedArrival({ ...base, status: 'PLACED', estimatedDeliveryMinutes: null })).toBeNull()
  })
})

describe('mainDish', () => {
  it('picks the line the customer spent most on', () => {
    const order = { items: [
      { foodName: 'Mint Margarita', lineTotal: 250 },
      { foodName: 'Chicken Biryani', lineTotal: 900 },
      { foodName: 'Raita', lineTotal: 100 },
    ] }
    expect(mainDish(order).foodName).toBe('Chicken Biryani')
  })

  it('returns null for an order without items', () => {
    expect(mainDish({ items: [] })).toBeNull()
    expect(mainDish(null)).toBeNull()
  })
})
