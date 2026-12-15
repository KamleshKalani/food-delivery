import { Clock } from 'lucide-react'
import { formatPrice } from '../utils/format'

/** Subtotal, delivery fee, small order fee and total, as the backend calculated them. */
export function CartTotals({ cart, className = '' }) {
  const fee = Number(cart.deliveryFee ?? 0)
  const smallOrderFee = Number(cart.smallOrderFee ?? 0)
  return (
    <dl className={`space-y-1.5 text-sm ${className}`}>
      <div className="flex justify-between text-stone-600"><dt>Subtotal</dt><dd>{formatPrice(cart.subtotal ?? cart.total)}</dd></div>
      <div className="flex justify-between text-stone-600">
        <dt>Delivery fee</dt>
        <dd className={fee > 0 ? '' : 'font-semibold text-emerald-700'}>{fee > 0 ? formatPrice(fee) : 'Free'}</dd>
      </div>
      {smallOrderFee > 0 && (
        <div className="flex justify-between text-stone-600"><dt>Small order fee</dt><dd>{formatPrice(smallOrderFee)}</dd></div>
      )}
      <div className="flex justify-between pt-1 text-base font-extrabold text-stone-900"><dt>Total</dt><dd>{formatPrice(cart.total)}</dd></div>
      {cart.deliveryMinutes && (
        <div className="flex items-center gap-1.5 pt-1 text-xs text-stone-500">
          <Clock className="size-3.5" aria-hidden="true" /> Delivery in about {cart.deliveryMinutes} min
        </div>
      )}
    </dl>
  )
}

/**
 * Below the minimum the customer can still order: the shortfall is a small order fee. This explains the fee and how to
 * avoid it, without pushing them to add food. Renders nothing once the minimum is reached.
 */
export function MinimumOrderNotice({ cart, className = '' }) {
  const fee = Number(cart.smallOrderFee ?? cart.amountToMinimum ?? 0)
  if (fee <= 0) return null
  const minimum = Number(cart.minimumOrder)
  const percent = Math.min(100, Math.round((Number(cart.subtotal) / minimum) * 100))
  return (
    <div className={`rounded-xl bg-amber-50 px-3 py-2.5 text-xs text-amber-900 ${className}`} role="status">
      <p>
        Orders under {formatPrice(minimum)} have a small order fee of <strong>{formatPrice(fee)}</strong>.
        {' '}Add {formatPrice(fee)} more of food and it is removed.
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-amber-200" aria-hidden="true">
        <div className="h-full rounded-full bg-amber-500" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}
