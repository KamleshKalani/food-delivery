import { useCallback, useEffect, useState } from 'react'
import { adminApi } from '../../api/services'
import ErrorMessage from '../../components/ErrorMessage'
import PaymentInfo from '../../components/PaymentInfo'
import Spinner from '../../components/Spinner'
import StatusBadge from '../../components/StatusBadge'
import { getErrorMessage } from '../../utils/errors'
import { formatDate, formatPrice } from '../../utils/format'

const ROLE_LABELS = { CUSTOMER: 'Customer', RESTAURANT_OWNER: 'Restaurant owner', ADMIN: 'Admin' }

export default function AdminPanel() {
  const [tab, setTab] = useState('orders')
  const [users, setUsers] = useState(null)
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setError('')
    try {
      const [u, o] = await Promise.all([adminApi.users(), adminApi.orders()])
      setUsers(u)
      setOrders(o)
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const revenue = orders?.filter((o) => o.paymentStatus === 'PAID').reduce((sum, o) => sum + Number(o.totalAmount), 0) ?? 0

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-extrabold text-stone-900">Admin</h1>
      <div className="mt-4"><ErrorMessage message={error} onRetry={load} /></div>
      {!users && !error ? <Spinner /> : users && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              ['Users', users.length],
              ['Orders', orders.length],
              ['Revenue received', formatPrice(revenue)],
            ].map(([label, value]) => (
              <div key={label} className="card p-5">
                <p className="text-sm text-stone-500">{label}</p>
                <p className="mt-1 text-2xl font-extrabold text-stone-900">{value}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex gap-2" role="tablist">
            {[['orders', 'Orders'], ['users', 'Users']].map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === key ? 'bg-stone-900 text-stone-50' : 'bg-surface text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100'}`}>
                {label}
              </button>
            ))}
          </div>

          <div className="card mt-4 overflow-x-auto">
            {tab === 'orders' ? (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-stone-200 text-stone-500">
                  <tr><th className="p-3">#</th><th className="p-3">Restaurant</th><th className="p-3">Customer</th><th className="p-3">Date</th><th className="p-3">Status</th><th className="p-3">Payment</th><th className="p-3 text-right">Total</th></tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {orders.length === 0 && <tr><td colSpan={7} className="p-6 text-center text-stone-500">No orders yet</td></tr>}
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td className="p-3 font-medium">{o.id}</td>
                      <td className="p-3">{o.restaurantName}</td>
                      <td className="p-3">{o.customerName}</td>
                      <td className="p-3 text-stone-500">{formatDate(o.createdAt)}</td>
                      <td className="p-3"><StatusBadge status={o.status} /></td>
                      <td className="p-3"><PaymentInfo order={o} /></td>
                      <td className="p-3 text-right font-medium">{formatPrice(o.totalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-stone-200 text-stone-500">
                  <tr><th className="p-3">#</th><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Role</th><th className="p-3">Joined</th></tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="p-3 font-medium">{u.id}</td>
                      <td className="p-3">{u.fullName}</td>
                      <td className="p-3 text-stone-600">{u.email}</td>
                      <td className="p-3">{ROLE_LABELS[u.role] ?? u.role}</td>
                      <td className="p-3 text-stone-500">{formatDate(u.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  )
}
