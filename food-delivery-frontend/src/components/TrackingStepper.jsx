import { Bike, Check, ChefHat, CircleX, House, ReceiptText, ThumbsUp } from 'lucide-react'
import { formatTime } from '../utils/format'
import { STATUS_LABELS, trackingSteps } from '../utils/orderStatus'

const ICONS = {
  PLACED: ReceiptText,
  ACCEPTED: ThumbsUp,
  PREPARING: ChefHat,
  OUT_FOR_DELIVERY: Bike,
  DELIVERED: House,
  CANCELLED: CircleX,
}

const CIRCLE = {
  done: 'bg-orange-500 text-white',
  current: 'bg-orange-500 text-white ring-4 ring-orange-500/30',
  upcoming: 'border border-white/15 bg-white/5 text-stone-500',
  cancelled: 'bg-red-500 text-white',
}

/**
 * Live order stepper for the dark tracking card.
 * Vertical on phones, horizontal from md up. Times come from the order's status history.
 */
export default function TrackingStepper({ order }) {
  const steps = trackingSteps(order)
  return (
    <ol className="flex flex-col gap-0 md:flex-row" aria-label="Order progress">
      {steps.map((step, i) => {
        const Icon = step.state === 'done' && step.status !== 'DELIVERED' ? Check : ICONS[step.status]
        const last = i === steps.length - 1
        const lineDone = steps[i + 1] && steps[i + 1].state !== 'upcoming'
        return (
          <li key={step.status} className="relative flex flex-1 gap-4 pb-6 last:pb-0 md:flex-col md:items-center md:gap-3 md:pb-0 md:text-center"
            aria-current={step.state === 'current' ? 'step' : undefined}>
            {!last && (
              <span aria-hidden="true"
                className={`absolute top-11 bottom-1 left-5 w-0.5 -translate-x-1/2 md:top-5 md:right-[calc(-50%+1.75rem)] md:bottom-auto md:left-[calc(50%+1.75rem)] md:h-0.5 md:w-auto md:translate-x-0 ${lineDone ? 'bg-orange-500' : 'bg-white/10'}`} />
            )}
            <span className={`relative flex size-10 shrink-0 items-center justify-center rounded-full ${CIRCLE[step.state]}`}>
              {step.state === 'current' && <span className="absolute inset-0 animate-ping rounded-full bg-orange-500/40 motion-reduce:hidden" aria-hidden="true" />}
              <Icon className="relative size-5" aria-hidden="true" />
            </span>
            <span className="pt-1 md:pt-0">
              <span className={`block text-sm font-semibold ${step.state === 'upcoming' ? 'text-stone-500' : 'text-white'}`}>
                {STATUS_LABELS[step.status]}
              </span>
              <span className="block text-xs text-stone-400">
                {step.at ? formatTime(step.at) : step.state === 'current' ? 'Now' : step.state === 'upcoming' ? 'Pending' : '·'}
              </span>
            </span>
            <span className="sr-only">
              {step.state === 'done' ? ' (done)' : step.state === 'current' ? ' (current step)' : step.state === 'cancelled' ? '' : ' (not yet)'}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
