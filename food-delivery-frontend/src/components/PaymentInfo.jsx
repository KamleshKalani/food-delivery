import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS, PAYMENT_STATUS_STYLES } from '../utils/orderStatus'

/** "Card · Paid", "Cash on delivery · Unpaid", … */
export default function PaymentInfo({ order }) {
  return (
    <span className="text-sm">
      <span className="text-stone-500">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</span>
      {' · '}
      <span className={`font-medium ${PAYMENT_STATUS_STYLES[order.paymentStatus]}`}>
        {PAYMENT_STATUS_LABELS[order.paymentStatus]}
      </span>
    </span>
  )
}
