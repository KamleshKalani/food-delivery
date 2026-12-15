import { AlertTriangle, ArrowRight, ShoppingBag, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatPrice } from '../utils/format'
import { CartTotals, MinimumOrderNotice } from './CartTotals'
import FoodImage from './FoodImage'
import QuantityStepper from './QuantityStepper'

/**
 * Cart summary beside a restaurant menu. Shows one of: log-in prompt, empty cart, a cart from another
 * restaurant, or this restaurant's items with steppers and the checkout button.
 */
export default function CartPanel({ restaurant, user, actions, maxQuantity = 50 }) {
  const { cart, isBusy, increase, decrease, removeItem } = actions
  const isCustomer = user?.role === 'CUSTOMER'
  const cartIsHere = cart.restaurantId === restaurant.id && cart.totalQuantity > 0
  const hasUnavailable = cartIsHere && cart.items.some((i) => !i.available)

  return (
    <div className="card p-5" aria-labelledby="cart-title">
      <div className="flex items-center justify-between">
        <h2 id="cart-title" className="text-lg font-extrabold text-stone-900">
          Your cart{cartIsHere && <span className="ml-1 text-stone-400">({cart.totalQuantity})</span>}
        </h2>
        {cartIsHere && (
          <button type="button" onClick={actions.onClearRequest} className="text-sm font-bold text-orange-600 hover:underline">
            Clear all
          </button>
        )}
      </div>

      {!user ? (
        <EmptyCart text="Log in as a customer to start an order.">
          <Link to="/login" state={{ from: `/restaurants/${restaurant.id}` }} className="btn-primary mt-4 w-full">Log in to order</Link>
        </EmptyCart>
      ) : !isCustomer ? (
        <EmptyCart text="Only customer accounts can order." />
      ) : !cartIsHere && cart.totalQuantity > 0 ? (
        <EmptyCart text={`Your cart has ${cart.totalQuantity} item${cart.totalQuantity === 1 ? '' : 's'} from ${cart.restaurantName}. A cart holds one restaurant at a time.`}>
          <Link to={`/restaurants/${cart.restaurantId}`} className="btn-secondary mt-4 w-full">Back to {cart.restaurantName}</Link>
        </EmptyCart>
      ) : !cartIsHere ? (
        <EmptyCart text={restaurant.open ? 'Add dishes from the menu to start your order.' : 'This restaurant is closed right now.'} />
      ) : (
        <>
          <ul className="mt-4 divide-y divide-stone-100">
            {cart.items.map((item) => (
              <li key={item.id} className="flex gap-3 py-3">
                <FoodImage src={item.imageUrl} className="h-14 w-14" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-bold text-stone-900">{item.foodName}</p>
                    <button type="button" onClick={() => removeItem(item)} disabled={isBusy(item.foodId)}
                      className="flex-none rounded-full p-0.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700" aria-label={`Remove ${item.foodName}`}>
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {item.available ? (
                    <p className="text-xs text-stone-500">{formatPrice(item.unitPrice)} each</p>
                  ) : (
                    <p className="flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" /> No longer available
                    </p>
                  )}
                  <div className="mt-2 flex items-center justify-between">
                    <QuantityStepper size="sm" quantity={item.quantity} max={maxQuantity} label={item.foodName}
                      busy={isBusy(item.foodId)} onIncrease={() => increase(item)} onDecrease={() => decrease(item)} />
                    <span className="text-sm font-bold text-stone-900">{formatPrice(item.lineTotal)}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <CartTotals cart={cart} className="mt-2 border-t border-stone-100 pt-4" />
          <MinimumOrderNotice cart={cart} className="mt-3" />

          {hasUnavailable && (
            <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">Remove unavailable dishes to continue.</p>
          )}
          {!restaurant.open && (
            <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">The restaurant is closed, so you cannot check out now.</p>
          )}
          {hasUnavailable || !restaurant.open ? (
            <button type="button" className="btn-primary mt-4 w-full" disabled>Proceed to checkout</button>
          ) : (
            <Link to="/cart" className="btn-primary mt-4 w-full">Proceed to checkout <ArrowRight className="h-4 w-4" /></Link>
          )}
        </>
      )}
    </div>
  )
}

function EmptyCart({ text, children }) {
  return (
    <div className="mt-4 flex flex-col items-center rounded-2xl bg-stone-50 px-4 py-8 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface text-orange-500 shadow-soft">
        <ShoppingBag className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-3 text-sm text-stone-500">{text}</p>
      {children}
    </div>
  )
}
