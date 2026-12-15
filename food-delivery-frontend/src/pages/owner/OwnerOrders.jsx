import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ownerApi, restaurantApi } from '../../api/services'
import EmptyState from '../../components/EmptyState'
import ErrorMessage from '../../components/ErrorMessage'
import PaymentInfo from '../../components/PaymentInfo'
import Spinner from '../../components/Spinner'
import StatusBadge from '../../components/StatusBadge'
import { useLiveOrders } from '../../context/LiveContext'
import { useToast } from '../../context/ToastContext'
import { getErrorMessage } from '../../utils/errors'
import { formatDate, formatPrice } from '../../utils/format'
import { OWNER_ACTIONS, isActiveStatus } from '../../utils/orderStatus'

export default function OwnerOrders() {
  const { id } = useParams()
  const toast = useToast()
  const [restaurant, setRestaurant] = useState(null)
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('active')
  const [updating, setUpdating] = useState(null)

  const load = useCallback(async () => {
    try {
      const [r, list] = await Promise.all([restaurantApi.get(id), ownerApi.orders(id)])
      setRestaurant(r)
      setOrders(list)
      setError('')
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  // Live updates: new orders appear at the top, changed orders update in place.
  useLiveOrders((event) => {
    if (event.type === 'RECONNECTED') {
      load()
      return
    }
    const updated = event.order
    if (String(updated.restaurantId) !== String(id)) return // another of my restaurants
    setOrders((list) => {
      if (!list) return list
      return list.some((o) => o.id === updated.id)
        ? list.map((o) => (o.id === updated.id ? updated : o))
        : [updated, ...list]
    })
    if (event.type === 'NEW_ORDER') setTab('active')
  })

  const changeStatus = async (order, to) => {
    const refundNote = order.paymentStatus === 'PAID' ? ' The customer\'s card payment will be refunded.' : ''
    if (to === 'CANCELLED' && !window.confirm(`Cancel order #${order.id}?${refundNote}`)) return
    setUpdating(order.id)
    try {
      const updated = await ownerApi.updateOrderStatus(order.id, to)
      setOrders((list) => list.map((o) => (o.id === updated.id ? updated : o)))
    } catch (err) {
      toast.error(getErrorMessage(err))
      load()
    } finally {
      setUpdating(null)
    }
  }

  if (error && !orders) return <div className="container-page py-10"><ErrorMessage message={error} onRetry={load} /></div>
  if (!orders) return <Spinner />

  const active = orders.filter((o) => isActiveStatus(o.status))
  const done = orders.filter((o) => !isActiveStatus(o.status))
  const shown = tab === 'active' ? active : done

  return (
    <div className="container-page py-8">
      <Link to="/owner" className="text-sm text-stone-500 hover:underline">← My restaurants</Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-stone-900">Orders · {restaurant?.name}</h1>
        <button type="button" className="btn-secondary btn-sm" onClick={load}>↻ Refresh</button>
      </div>

      <div className="mt-5 flex gap-2" role="tablist">
        {[['active', `Active (${active.length})`], ['done', `Completed (${done.length})`]].map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === key ? 'bg-stone-900 text-stone-50' : 'bg-surface text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100'}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-4">
        <ErrorMessage message={error} onRetry={load} />
        {shown.length === 0 && (
          <EmptyState icon="🧾" title={tab === 'active' ? 'No active orders' : 'No completed orders yet'}>
            {tab === 'active' && 'New orders appear here instantly.'}
          </EmptyState>
        )}
        {shown.map((order) => (
          <article key={order.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-bold text-stone-900">Order #{order.id}</h2>
                <p className="text-sm text-stone-500">{order.customerName} · {formatDate(order.createdAt)}</p>
              </div>
              <StatusBadge status={order.status} />
            </div>
            <ul className="mt-3 space-y-1 text-sm">
              {order.items.map((i, idx) => (
                <li key={idx} className="flex justify-between gap-3">
                  <span><span className="font-semibold">{i.quantity}×</span> {i.foodName}</span>
                  <span className="text-stone-500">{formatPrice(i.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-stone-500">
              📍 {[order.deliveryAddress?.street, order.deliveryAddress?.city, order.deliveryAddress?.postalCode].filter(Boolean).join(', ')}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3">
              <span className="flex items-center gap-3">
                <span className="font-bold">{formatPrice(order.totalAmount)}</span>
                <PaymentInfo order={order} />
              </span>
              <div className="flex gap-2">
                {OWNER_ACTIONS[order.status].map((a) => (
                  <button key={a.to} type="button" className={`${a.style} btn-sm`} disabled={updating === order.id}
                    onClick={() => changeStatus(order, a.to)}>
                    {a.label}
                  </button>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
