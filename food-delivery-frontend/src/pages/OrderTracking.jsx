import { ArrowRight, Banknote, ChevronLeft, Clock, CreditCard, MapPin, Phone, RefreshCw, Store } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { orderApi } from '../api/services'
import ConfirmDialog from '../components/ConfirmDialog'
import ErrorMessage from '../components/ErrorMessage'
import PaymentInfo from '../components/PaymentInfo'
import RateOrder from '../components/RateOrder'
import { RestaurantCover } from '../components/RestaurantCard'
import TrackingStepper from '../components/TrackingStepper'
import { useLive, useLiveOrders } from '../context/LiveContext'
import { useToast } from '../context/ToastContext'
import { usePaymentReturn, usePayNow } from '../hooks/usePayment'
import { getErrorMessage } from '../utils/errors'
import { formatDate, formatPrice, formatTime } from '../utils/format'
import { STATUS_HEADLINES, canCustomerCancel, estimatedArrival, isActiveStatus } from '../utils/orderStatus'

export default function OrderTracking() {
  const { id } = useParams()
  const toast = useToast()
  const { connected } = useLive()
  const { paying, payNow } = usePayNow()
  const [reload, setReload] = useState(0)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  // Remembers which order this customer cancelled here, to pick the most useful next step.
  const [cancelledId, setCancelledId] = useState(null)

  // Loading is derived from the request key, so the effect only sets state when data arrives.
  const key = `${id}#${reload}`
  const [result, setResult] = useState({ key: null, order: null, error: '' })
  useEffect(() => {
    let active = true
    orderApi.get(id)
      .then((order) => active && setResult({ key, order, error: '' }))
      .catch((err) => active && setResult({ key, order: null, error: getErrorMessage(err) }))
    return () => { active = false }
  }, [id, key])
  const loading = result.key !== key
  const order = loading ? null : result.order

  const showOrder = (updated) => setResult((r) => (r.order?.id === updated.id ? { ...r, order: updated } : r))
  const refresh = () => setReload((r) => r + 1)

  useLiveOrders((event) => {
    if (event.type === 'RECONNECTED') refresh()
    else if (event.order) showOrder(event.order)
  })
  usePaymentReturn(refresh)

  if (loading) return <TrackingSkeleton />
  if (result.error) {
    return (
      <div className="container-page py-10">
        <ErrorMessage message={result.error} onRetry={refresh} />
        <Link to="/orders" className="btn-secondary mt-4">Back to my orders</Link>
      </div>
    )
  }

  const cancel = async () => {
    setCancelling(true)
    try {
      const updated = await orderApi.cancel(order.id)
      showOrder(updated)
      setCancelledId(updated.id)
      setCancelOpen(false)
      toast.success(updated.paymentStatus === 'REFUNDED' ? `Order #${order.id} cancelled and refunded` : `Order #${order.id} cancelled`)
    } catch (err) {
      toast.error(getErrorMessage(err))
      setCancelOpen(false)
      refresh()
    } finally {
      setCancelling(false)
    }
  }

  const active = isActiveStatus(order.status)
  const arrival = estimatedArrival(order)
  const fee = Number(order.deliveryFee ?? 0)
  const itemCount = order.items.reduce((n, i) => n + i.quantity, 0)
  const address = [order.deliveryAddress?.street, order.deliveryAddress?.city, order.deliveryAddress?.postalCode].filter(Boolean).join(', ')

  return (
    <div className="container-page py-6 sm:py-8">
      <Link to="/orders" className="inline-flex items-center gap-1 text-sm font-semibold text-stone-600 hover:text-stone-900">
        <ChevronLeft className="size-4" aria-hidden="true" /> My orders
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {/* Dark tracking card */}
          <section className="stay-dark relative overflow-hidden rounded-3xl bg-stone-900 p-6 text-white shadow-lift ring-white/10 sm:p-8 dark:ring-1" aria-labelledby="tracking-title">
            <div className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-orange-500/25 blur-3xl" aria-hidden="true" />
            <div className="relative">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-stone-400">Order #{order.id} · {formatDate(order.createdAt)}</p>
                {active && <LiveIndicator connected={connected} onRefresh={refresh} />}
              </div>
              <h1 id="tracking-title" className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl" aria-live="polite">
                {STATUS_HEADLINES[order.status]}
              </h1>
              <p className="mt-1 text-stone-300">
                from <Link to={`/restaurants/${order.restaurantId}`} className="font-semibold text-orange-300 hover:underline">{order.restaurantName}</Link>
              </p>
              {arrival && (
                <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-sm font-semibold">
                  <Clock className="size-4 text-orange-300" aria-hidden="true" />
                  Estimated arrival around {formatTime(arrival)}
                </p>
              )}

              {order.status === 'PENDING_PAYMENT' ? (
                <div className="mt-6 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                  <p className="text-sm text-stone-300">
                    {order.paymentStatus === 'FAILED' ? 'The last payment attempt expired or failed.' : 'This order is waiting for card payment.'}
                    {' '}The restaurant will see it once it is paid.
                  </p>
                  <button type="button" className="btn-primary mt-3" disabled={paying === order.id} onClick={() => payNow(order.id)}>
                    <CreditCard className="size-4" aria-hidden="true" />
                    {paying === order.id ? 'Opening…' : `Pay ${formatPrice(order.totalAmount)}`}
                  </button>
                </div>
              ) : (
                <div className="mt-8"><TrackingStepper order={order} /></div>
              )}
              {order.status === 'CANCELLED' && <CancelledNextSteps order={order} cancelledHere={cancelledId === order.id} />}
            </div>
          </section>

          <RateOrder order={order} onRated={showOrder} />

          {/* Items */}
          <section className="card p-5 sm:p-6" aria-labelledby="items-title">
            <div className="flex items-baseline justify-between">
              <h2 id="items-title" className="text-lg font-bold text-stone-900">Order summary</h2>
              <span className="text-sm text-stone-500">{itemCount} {itemCount === 1 ? 'item' : 'items'}</span>
            </div>
            <ul className="mt-4 divide-y divide-stone-100">
              {order.items.map((item, idx) => (
                <li key={idx} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span className="flex items-center gap-3">
                    <span className="flex size-7 items-center justify-center rounded-lg bg-orange-50 text-xs font-bold text-orange-700">{item.quantity}×</span>
                    <span className="font-medium text-stone-800">{item.foodName}</span>
                  </span>
                  <span className="text-stone-700">{formatPrice(item.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-2 space-y-1.5 border-t border-stone-100 pt-4 text-sm">
              <div className="flex justify-between text-stone-600"><dt>Subtotal</dt><dd>{formatPrice(order.subtotal ?? order.totalAmount)}</dd></div>
              <div className="flex justify-between text-stone-600">
                <dt>Delivery fee</dt><dd className={fee > 0 ? '' : 'font-semibold text-emerald-700'}>{fee > 0 ? formatPrice(fee) : 'Free'}</dd>
              </div>
              {Number(order.smallOrderFee ?? 0) > 0 && (
                <div className="flex justify-between text-stone-600"><dt>Small order fee</dt><dd>{formatPrice(order.smallOrderFee)}</dd></div>
              )}
              <div className="flex items-center justify-between pt-1">
                <dt className="font-bold text-stone-900">Total</dt>
                <dd className="text-lg font-extrabold text-stone-900">{formatPrice(order.totalAmount)}</dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Side column */}
        <aside className="space-y-4">
          <section className="card overflow-hidden" aria-label="Restaurant">
            <RestaurantCover restaurant={{ id: order.restaurantId, name: order.restaurantName, imageUrl: order.restaurantImageUrl }} className="h-28" />
            <div className="p-5">
              <Link to={`/restaurants/${order.restaurantId}`} className="font-bold text-stone-900 hover:underline">{order.restaurantName}</Link>
              {order.restaurantPhone && (
                <a href={`tel:${order.restaurantPhone}`} className="btn-secondary mt-3 w-full">
                  <Phone className="size-4" aria-hidden="true" /> Call {order.restaurantPhone}
                </a>
              )}
            </div>
          </section>

          <section className="card space-y-4 p-5">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-stone-900">
                <MapPin className="size-4 text-orange-500" aria-hidden="true" /> Delivery address
              </h2>
              <p className="mt-1 text-sm text-stone-600">{address}</p>
            </div>
            <div className="border-t border-stone-100 pt-4">
              <h2 className="flex items-center gap-2 text-sm font-bold text-stone-900">
                {order.paymentMethod === 'CARD'
                  ? <CreditCard className="size-4 text-orange-500" aria-hidden="true" />
                  : <Banknote className="size-4 text-orange-500" aria-hidden="true" />}
                Payment
              </h2>
              <p className="mt-1"><PaymentInfo order={order} /></p>
            </div>
          </section>

          {canCustomerCancel(order.status) && (
            <button type="button" className="btn-secondary w-full text-red-600 dark:text-red-400" onClick={() => setCancelOpen(true)}>
              Cancel order
            </button>
          )}
        </aside>
      </div>

      <ConfirmDialog open={cancelOpen} title={`Cancel order #${order.id}?`} confirmLabel="Cancel order" cancelLabel="Keep order"
        busy={cancelling} onConfirm={cancel} onCancel={() => setCancelOpen(false)}>
        You can cancel until the restaurant accepts it.
        {order.paymentStatus === 'PAID' && ' Your card payment will be refunded.'}
      </ConfirmDialog>
    </div>
  )
}

function LiveIndicator({ connected, onRefresh }) {
  if (connected) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
        <span className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:hidden" />
          <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
        </span>
        Live updates
      </span>
    )
  }
  return (
    <button type="button" onClick={onRefresh}
      className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-stone-300 hover:bg-white/15">
      <RefreshCw className="size-3.5" aria-hidden="true" /> Offline · Refresh
    </button>
  )
}

function TrackingSkeleton() {
  return (
    <div className="container-page py-6 sm:py-8" aria-busy="true" aria-label="Loading order">
      <div className="h-4 w-24 animate-pulse rounded bg-stone-200" />
      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <div className="h-72 animate-pulse rounded-3xl bg-stone-300" />
          <div className="h-48 animate-pulse rounded-3xl bg-stone-200" />
        </div>
        <div className="h-80 animate-pulse rounded-3xl bg-stone-200" />
      </div>
    </div>
  )
}

/**
 * After a cancel the customer stays here, so the confirmation and refund state stay visible, and gets a next step.
 * A customer can only cancel before the restaurant accepts, usually to change the order, so right after their own
 * cancel the restaurant's menu comes first. Otherwise (restaurant rejected it, or an old order) browsing comes first.
 */
function CancelledNextSteps({ order, cancelledHere }) {
  const money = order.paymentStatus === 'REFUNDED'
    ? `A refund of ${formatPrice(order.totalAmount)} has been issued to your card.`
    : order.paymentStatus === 'PAID' ? null : 'You have not been charged for this order.'
  const again = (
    <Link key="again" to={`/restaurants/${order.restaurantId}`} className={cancelledHere ? 'btn-primary' : NEXT_SECONDARY}>
      <Store className="size-4" aria-hidden="true" /> Order again from {order.restaurantName}
    </Link>
  )
  const browse = (
    <Link key="browse" to="/restaurants" className={cancelledHere ? NEXT_SECONDARY : 'btn-primary'}>
      Browse restaurants <ArrowRight className="size-4" aria-hidden="true" />
    </Link>
  )
  return (
    <div className="mt-6 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10" data-testid="cancelled-next-steps">
      {money && <p className="text-sm text-stone-300">{money}</p>}
      <div className={`flex flex-wrap gap-3 ${money ? 'mt-3' : ''}`}>
        {cancelledHere ? [again, browse] : [browse, again]}
      </div>
    </div>
  )
}

const NEXT_SECONDARY = 'inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white ring-1 ring-white/25 transition hover:bg-white/10 focus-visible:ring-4 focus-visible:ring-white/30 focus-visible:outline-none'
