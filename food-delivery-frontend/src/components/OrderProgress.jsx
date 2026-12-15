import { ORDER_STEPS, STATUS_LABELS } from '../utils/orderStatus'

/** Step indicator: Placed → Accepted → Preparing → Out for delivery → Delivered. */
export default function OrderProgress({ status }) {
  if (status === 'CANCELLED') return null
  const current = ORDER_STEPS.indexOf(status)
  return (
    <ol className="flex items-center gap-1" aria-label="Order progress">
      {ORDER_STEPS.map((step, i) => (
        <li key={step} className="flex flex-1 flex-col gap-1">
          <span className={`h-1.5 rounded-full ${i <= current ? 'bg-orange-500' : 'bg-stone-200'}`} />
          <span className={`hidden text-[11px] sm:block ${i <= current ? 'font-medium text-stone-700' : 'text-stone-400'}`}>
            {STATUS_LABELS[step]}
          </span>
        </li>
      ))}
    </ol>
  )
}
