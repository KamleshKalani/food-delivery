import { Minus, Plus, Trash2 } from 'lucide-react'

/**
 * − qty + control. At quantity 1 the minus button becomes a bin, because pressing it removes the item.
 * `label` names the item for screen readers ("Increase Chicken Tikka").
 */
export default function QuantityStepper({ quantity, onIncrease, onDecrease, max = 50, busy = false, label, size = 'md' }) {
  const small = size === 'sm'
  const button = `flex items-center justify-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-40 ${
    small ? 'h-7 w-7' : 'h-9 w-9'}`
  const icon = small ? 'h-3.5 w-3.5' : 'h-4 w-4'
  const removes = quantity <= 1

  return (
    <div className={`inline-flex items-center gap-1 rounded-full bg-orange-50 p-0.5 ring-1 ring-orange-100 ${busy ? 'opacity-70' : ''}`}
      role="group" aria-label={`Quantity of ${label}`}>
      <button type="button" onClick={onDecrease} disabled={busy}
        className={`${button} text-orange-700 hover:bg-surface`}
        aria-label={removes ? `Remove ${label}` : `Decrease ${label}`}>
        {removes ? <Trash2 className={icon} /> : <Minus className={icon} />}
      </button>
      <span className={`min-w-6 text-center font-bold text-stone-900 tabular-nums ${small ? 'text-xs' : 'text-sm'}`} aria-live="polite">
        {quantity}
      </span>
      <button type="button" onClick={onIncrease} disabled={busy || quantity >= max}
        className={`${button} brand-solid brand-solid-hover shadow-brand`}
        aria-label={`Increase ${label}`}>
        <Plus className={icon} />
      </button>
    </div>
  )
}
