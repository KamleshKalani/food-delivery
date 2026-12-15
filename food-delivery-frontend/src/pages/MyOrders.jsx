import { ArrowRight, CreditCard, RefreshCw, Star } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { orderApi } from '../api/services'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'
import OrderProgress from '../components/OrderProgress'
import { Stars } from '../components/Rating'
import { RestaurantCover } from '../components/RestaurantCard'
import StatusBadge from '../components/StatusBadge'
import { useLiveOrders } from '../context/LiveContext'
import { usePaymentReturn, usePayNow } from '../hooks/usePayment'
import { getErrorMessage } from '../utils/errors'
import { formatDate, formatPrice } from '../utils/format'
import { isActiveStatus, mainDish } from '../utils/orderStatus'

export default function MyOrders() {
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')
  const { paying, payNow } = usePayNow()

  const load = useCallback(async () => {
    try {
      setOrders(await orderApi.mine())
      setError('')
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // Live updates over WebSocket: replace the changed order in place (or add it if it is new).
  useLiveOrders((event) => {
    if (event.type === 'RECONNECTED') {
      load()
      return
    }
    const updated = event.order
    setOrders((list) => {
      if (!list) return list
      return list.some((o) => o.id === updated.id)
        ? list.map((o) => (o.id === updated.id ? updated : o))
        : [updated, ...list]
    })
  })

  // Older Stripe sessions return here instead of the tracking page.
  usePaymentReturn(load)

  const active = orders?.filter((o) => isActiveStatus(o.status)) ?? []
  const past = orders?.filter((o) => !isActiveStatus(o.status)) ?? []

  return (
    <div className="container-page py-8">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">My orders</h1>
          <p className="mt-1 text-sm text-stone-500">Track live orders and look back at past ones.</p>
        </div>
        <button type="button" className="btn-secondary btn-sm" onClick={load}>
          <RefreshCw className="size-3.5" aria-hidden="true" /> Refresh
        </button>
      </div>

      <div className="mt-6 space-y-8">
        <ErrorMessage message={error} onRetry={load} />
        {!orders && !error && <OrdersSkeleton />}
        {orders?.length === 0 && (
          <EmptyState icon="🧾" title="No orders yet">
            <Link to="/restaurants" className="btn-primary mt-3">Find something to eat</Link>
          </EmptyState>
        )}

        {active.length > 0 && (
          <section aria-labelledby="active-title">
            <h2 id="active-title" className="section-title">In progress</h2>
            <div className="mt-4 space-y-4">
              {active.map((order) => (
                <OrderCard key={order.id} order={order} paying={paying === order.id} onPay={() => payNow(order.id)} />
              ))}
            </div>
          </section>
        )}

        {past.length > 0 && (
          <section aria-labelledby="past-title">
            <h2 id="past-title" className="section-title">Past orders</h2>
            <div className="mt-4 space-y-3">
              {past.map((order) => <OrderCard key={order.id} order={order} />)}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

/** Main dish photo (falls back to the restaurant photo); "+2" says how many other dishes the order has. */
function OrderThumbnail({ order }) {
  const dish = mainDish(order)
  const withPhoto = dish?.imageUrl ? dish : order.items.find((i) => i.imageUrl)
  const others = order.items.length - 1
  return (
    <div className="relative size-16 shrink-0">
      <div className="size-full overflow-hidden rounded-2xl">
        <RestaurantCover className="h-full" restaurant={{
          id: order.restaurantId, name: withPhoto?.foodName ?? order.restaurantName,
          imageUrl: withPhoto?.imageUrl ?? order.restaurantImageUrl,
        }} />
      </div>
      {others > 0 && (
        <span className="absolute -right-1.5 -bottom-1.5 rounded-full bg-stone-900 px-1.5 py-0.5 text-[11px] font-bold text-stone-50 ring-2 ring-surface"
          aria-label={`and ${others} more ${others === 1 ? 'dish' : 'dishes'}`}>
          +{others}
        </span>
      )}
    </div>
  )
}

function OrderCard({ order, paying = false, onPay }) {
  const active = isActiveStatus(order.status)
  const summary = order.items.map((i) => `${i.quantity}× ${i.foodName}`).join(', ')

  return (
    <article className="card p-4 sm:p-5">
      <div className="flex gap-4">
        <OrderThumbnail order={order} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate font-bold text-stone-900">{order.restaurantName}</h3>
              <p className="text-xs text-stone-500">Order #{order.id} · {formatDate(order.createdAt)}</p>
            </div>
            <StatusBadge status={order.status} />
          </div>
          <p className="mt-2 truncate text-sm text-stone-600" title={summary}>{summary}</p>
        </div>
      </div>

      {active && order.status !== 'PENDING_PAYMENT' && <div className="mt-4"><OrderProgress status={order.status} /></div>}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3">
        <span className="flex items-center gap-3">
          <span className="font-extrabold text-stone-900">{formatPrice(order.totalAmount)}</span>
          {order.review && <Stars value={order.review.rating} className="size-3.5" />}
        </span>
        <div className="flex items-center gap-2">
          {order.reviewable && (
            <Link to={`/orders/${order.id}#rate`} className="btn-primary btn-sm" aria-label={`Rate order #${order.id}`}>
              <Star className="size-3.5" aria-hidden="true" /> Rate order
            </Link>
          )}
          {order.status === 'PENDING_PAYMENT' && (
            <button type="button" className="btn-secondary btn-sm" disabled={paying} onClick={onPay}>
              <CreditCard className="size-3.5" aria-hidden="true" /> {paying ? 'Opening…' : 'Pay now'}
            </button>
          )}
          <Link to={`/orders/${order.id}`} className={active ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}
            aria-label={`${active ? 'Track' : 'View'} order #${order.id}`}>
            {active ? 'Track order' : 'View details'} <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  )
}

function OrdersSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading orders">
      {[0, 1, 2].map((i) => <div key={i} className="h-36 animate-pulse rounded-3xl bg-stone-200" />)}
    </div>
  )
}
