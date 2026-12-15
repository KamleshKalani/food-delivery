import { Banknote, CreditCard, ShoppingBag, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { orderApi, paymentApi } from '../api/services'
import { CartTotals, MinimumOrderNotice } from '../components/CartTotals'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'
import FoodImage from '../components/FoodImage'
import QuantityStepper from '../components/QuantityStepper'
import { useCart } from '../context/CartContext'
import useCartActions from '../hooks/useCartActions'
import { useToast } from '../context/ToastContext'
import { getErrorMessage, getFieldErrors } from '../utils/errors'
import { formatPrice } from '../utils/format'

const ADDRESS_KEY = 'fooddash_last_address'

function loadLastAddress() {
  try {
    return JSON.parse(localStorage.getItem(ADDRESS_KEY)) || { street: '', city: '', postalCode: '' }
  } catch {
    return { street: '', city: '', postalCode: '' }
  }
}

export default function Cart() {
  const { cart, clear, refresh } = useCart()
  const actions = useCartActions()
  const [clearOpen, setClearOpen] = useState(false)
  const toast = useToast()
  const navigate = useNavigate()
  const [address, setAddress] = useState(loadLastAddress)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [placing, setPlacing] = useState(false)
  const [cardEnabled, setCardEnabled] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('CASH_ON_DELIVERY')

  useEffect(() => {
    paymentApi.config().then((c) => setCardEnabled(c.cardEnabled)).catch(() => setCardEnabled(false))
  }, [])

  const placeOrder = async (e) => {
    e.preventDefault()
    setPlacing(true)
    setError('')
    setErrors({})
    let leaving = false
    try {
      const body = { ...address, postalCode: address.postalCode.trim() || null }
      const order = await orderApi.place(body, paymentMethod)
      localStorage.setItem(ADDRESS_KEY, JSON.stringify(address))
      // The server has emptied the cart. Refresh it only after leaving this page,
      // otherwise the form flips to "Your cart is empty" while payment is starting.

      if (paymentMethod === 'CARD') {
        try {
          const { url } = await paymentApi.startCheckout(order.id)
          leaving = true // keep "Opening payment…" on screen until the browser leaves
          window.location.assign(url) // Stripe-hosted page; card details never touch our server
          return
        } catch (err) {
          toast.error(`Order #${order.id} is saved but payment could not start: ${getErrorMessage(err)} You can pay from the order page.`)
          navigate(`/orders/${order.id}`, { replace: true })
          refresh()
          return
        }
      }
      toast.success(`Order #${order.id} placed!`)
      navigate(`/orders/${order.id}`, { replace: true })
      refresh()
    } catch (err) {
      setErrors(getFieldErrors(err))
      setError(getErrorMessage(err, 'Could not place the order'))
    } finally {
      if (!leaving) setPlacing(false)
    }
  }

  if (cart.items.length === 0) {
    return (
      <div className="container-page py-10">
        <EmptyState icon="🛒" title="Your cart is empty">
          <Link to="/restaurants" className="btn-primary mt-3">Browse restaurants</Link>
        </EmptyState>
      </div>
    )
  }

  const unavailable = cart.items.some((i) => !i.available)
  const set = (field) => (e) => setAddress({ ...address, [field]: e.target.value })

  return (
    <div className="container-page py-8">
      <h1 className="section-title">Checkout</h1>
      <p className="mt-1 text-sm text-stone-500">
        Ordering from <Link to={`/restaurants/${cart.restaurantId}`} className="font-medium text-orange-700 hover:underline">{cart.restaurantName}</Link>
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <section className="card divide-y divide-stone-100 lg:self-start">
          <div className="flex items-center justify-between p-5">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-stone-900">
              <ShoppingBag className="h-5 w-5 text-orange-500" aria-hidden="true" /> Your items
            </h2>
            <button type="button" className="text-sm font-bold text-orange-600 hover:underline" onClick={() => setClearOpen(true)}>
              Clear all
            </button>
          </div>
          {cart.items.map((item) => (
            <div key={item.id} className="flex items-center gap-4 p-4 sm:px-5">
              <FoodImage src={item.imageUrl} className="h-16 w-16 sm:h-20 sm:w-20" />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold text-stone-900">{item.foodName}</p>
                  <button type="button" onClick={() => actions.removeItem(item)} disabled={actions.isBusy(item.foodId)}
                    className="rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700" aria-label={`Remove ${item.foodName}`}>
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-sm text-stone-500">{formatPrice(item.unitPrice)} each</p>
                {!item.available && <p className="text-xs font-semibold text-red-600 dark:text-red-400">No longer available. Please remove it.</p>}
                <div className="mt-2 flex items-center justify-between gap-3">
                  <QuantityStepper quantity={item.quantity} label={item.foodName} busy={actions.isBusy(item.foodId)}
                    onIncrease={() => actions.increase(item)} onDecrease={() => actions.decrease(item)} />
                  <span className="font-extrabold text-stone-900">{formatPrice(item.lineTotal)}</span>
                </div>
              </div>
            </div>
          ))}
          <div className="flex justify-between p-5">
            <Link to={`/restaurants/${cart.restaurantId}`} className="text-sm font-bold text-orange-600 hover:underline">+ Add more items</Link>
            <div className="text-right">
              <p className="text-sm text-stone-500">{cart.totalQuantity} items</p>
              <p className="text-lg font-bold">{formatPrice(cart.subtotal ?? cart.total)}</p>
            </div>
          </div>
        </section>

        <form onSubmit={placeOrder} className="card space-y-4 p-5 lg:self-start" noValidate>
          <h2 className="font-bold text-stone-900">Delivery address</h2>
          <ErrorMessage message={error} />
          <div>
            <label className="label" htmlFor="street">Street address</label>
            <input id="street" className="input" autoComplete="street-address" placeholder="House 12, Street 4, Block A"
              value={address.street} onChange={set('street')} />
            {errors['deliveryAddress.street'] && <p className="field-error">{errors['deliveryAddress.street']}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="city">City</label>
              <input id="city" className="input" autoComplete="address-level2" value={address.city} onChange={set('city')} />
              {errors['deliveryAddress.city'] && <p className="field-error">{errors['deliveryAddress.city']}</p>}
            </div>
            <div>
              <label className="label" htmlFor="postal">Postal code</label>
              <input id="postal" className="input" autoComplete="postal-code" value={address.postalCode} onChange={set('postalCode')} />
            </div>
          </div>
          <CartTotals cart={cart} className="border-t border-stone-200 pt-4" />
          <MinimumOrderNotice cart={cart} />
          <fieldset>
            <legend className="label">Payment</legend>
            <div className="space-y-2">
              {[
                { value: 'CASH_ON_DELIVERY', icon: Banknote, title: 'Cash on delivery', hint: 'Pay the rider when your food arrives', enabled: true },
                { value: 'CARD', icon: CreditCard, title: 'Card (Stripe)', hint: cardEnabled ? 'Secure payment on Stripe\'s page' : 'Not available right now', enabled: cardEnabled },
              ].map((m) => (
                <label key={m.value}
                  className={`flex items-start gap-3 rounded-2xl border-2 p-3.5 text-sm transition ${!m.enabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'} ${paymentMethod === m.value ? 'border-orange-400 bg-orange-50' : 'border-stone-100 hover:border-stone-200'}`}>
                  <input type="radio" name="paymentMethod" value={m.value} disabled={!m.enabled}
                    checked={paymentMethod === m.value} onChange={() => setPaymentMethod(m.value)}
                    className="mt-0.5 accent-orange-600" />
                  <m.icon className="mt-0.5 h-5 w-5 flex-none text-orange-500" aria-hidden="true" />
                  <span>
                    <span className="block font-semibold text-stone-800">{m.title}</span>
                    <span className="text-stone-500">{m.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <button type="submit" className="btn-primary w-full" disabled={placing || unavailable}>
            {placing
              ? (paymentMethod === 'CARD' ? 'Opening payment…' : 'Placing order…')
              : `${paymentMethod === 'CARD' ? 'Pay' : 'Place order'} · ${formatPrice(cart.total)}`}
          </button>
        </form>
      </div>

      <ConfirmDialog open={clearOpen} title="Clear your cart?" confirmLabel="Clear cart"
        onCancel={() => setClearOpen(false)}
        onConfirm={() => clear().then(() => setClearOpen(false)).catch((err) => toast.error(getErrorMessage(err)))}>
        All {cart.totalQuantity} items will be removed.
      </ConfirmDialog>
    </div>
  )
}
