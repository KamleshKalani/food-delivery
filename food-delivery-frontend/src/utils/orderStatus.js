export const ORDER_STEPS = ['PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED']

export const STATUS_LABELS = {
  PENDING_PAYMENT: 'Awaiting payment',
  PLACED: 'Placed',
  ACCEPTED: 'Accepted',
  PREPARING: 'Preparing',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
}

export const STATUS_STYLES = {
  PENDING_PAYMENT: 'bg-rose-100 text-rose-800',
  PLACED: 'bg-sky-100 text-sky-800',
  ACCEPTED: 'bg-indigo-100 text-indigo-800',
  PREPARING: 'bg-amber-100 text-amber-800',
  OUT_FOR_DELIVERY: 'bg-violet-100 text-violet-800',
  DELIVERED: 'bg-emerald-100 text-emerald-800',
  CANCELLED: 'bg-stone-200 text-stone-700',
}

/** Owner actions per status. Mirrors OrderStatus.canMoveTo on the backend. */
export const OWNER_ACTIONS = {
  PENDING_PAYMENT: [],
  PLACED: [
    { to: 'ACCEPTED', label: 'Accept', style: 'btn-primary' },
    { to: 'CANCELLED', label: 'Reject', style: 'btn-secondary' },
  ],
  ACCEPTED: [
    { to: 'PREPARING', label: 'Start preparing', style: 'btn-primary' },
    { to: 'CANCELLED', label: 'Cancel', style: 'btn-secondary' },
  ],
  PREPARING: [{ to: 'OUT_FOR_DELIVERY', label: 'Out for delivery', style: 'btn-primary' }],
  OUT_FOR_DELIVERY: [{ to: 'DELIVERED', label: 'Mark delivered', style: 'btn-primary' }],
  DELIVERED: [],
  CANCELLED: [],
}

export const PAYMENT_METHOD_LABELS = { CASH_ON_DELIVERY: 'Cash on delivery', CARD: 'Card' }

export const PAYMENT_STATUS_LABELS = { PENDING: 'Unpaid', PAID: 'Paid', FAILED: 'Payment failed', REFUNDED: 'Refunded' }

export const PAYMENT_STATUS_STYLES = {
  PENDING: 'text-stone-500',
  PAID: 'text-emerald-700',
  FAILED: 'text-red-600',
  REFUNDED: 'text-sky-700',
}

export const isActiveStatus = (status) => status !== 'DELIVERED' && status !== 'CANCELLED'

/** Big line on the tracking card. */
export const STATUS_HEADLINES = {
  PENDING_PAYMENT: 'Waiting for your card payment',
  PLACED: 'Waiting for the restaurant to accept',
  ACCEPTED: 'The restaurant accepted your order',
  PREPARING: 'Your food is being prepared',
  OUT_FOR_DELIVERY: 'Your order is on the way',
  DELIVERED: 'Delivered. Enjoy your meal!',
  CANCELLED: 'This order was cancelled',
}

export const canCustomerCancel = (status) => status === 'PLACED' || status === 'PENDING_PAYMENT'

/**
 * Steps for the tracking stepper, each with state done / current / upcoming / cancelled
 * and the time it happened (null when unknown, e.g. orders older than the status history).
 */
export function trackingSteps(order) {
  const times = Object.fromEntries((order.timeline ?? []).map((s) => [s.status, s.at]))

  if (order.status === 'CANCELLED') {
    const reached = ORDER_STEPS.filter((s) => times[s])
    return [
      ...reached.map((s) => ({ status: s, state: 'done', at: times[s] })),
      { status: 'CANCELLED', state: 'cancelled', at: times.CANCELLED ?? null },
    ]
  }

  const current = ORDER_STEPS.indexOf(order.status) // -1 while waiting for payment
  return ORDER_STEPS.map((s, i) => {
    let state = 'upcoming'
    if (i < current || (i === current && s === 'DELIVERED')) state = 'done'
    else if (i === current) state = 'current'
    return { status: s, state, at: times[s] ?? null }
  })
}

/**
 * When the food should arrive: the time the restaurant got the order plus the delivery estimate
 * copied onto the order. Null when there is nothing to promise (unpaid, finished, or no estimate).
 */
export function estimatedArrival(order) {
  if (!order.estimatedDeliveryMinutes || !isActiveStatus(order.status) || order.status === 'PENDING_PAYMENT') return null
  const placed = order.timeline?.find((s) => s.status === 'PLACED')?.at ?? order.createdAt
  return new Date(new Date(placed).getTime() + order.estimatedDeliveryMinutes * 60_000)
}

/** The line the customer spent most on, e.g. the biryani rather than the drink. Its photo represents the order. */
export function mainDish(order) {
  return [...(order?.items ?? [])].sort((a, b) => Number(b.lineTotal) - Number(a.lineTotal))[0] ?? null
}
