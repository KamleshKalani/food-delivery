import { Star } from 'lucide-react'
import { useState } from 'react'
import { formatRating } from '../utils/format'

/** "★ 4.5 (12)" from real reviews, or "New" when there are none. */
export function RatingBadge({ average, count, className = '' }) {
  if (!count) {
    return <span className={`inline-flex items-center rounded-full bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700 ${className}`}>New</span>
  }
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-bold text-stone-800 ${className}`}
      aria-label={`Rated ${formatRating(average)} out of 5 from ${count} ${count === 1 ? 'review' : 'reviews'}`}>
      <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
      {formatRating(average)}
      <span className="font-medium text-stone-500">({count})</span>
    </span>
  )
}

/** Read-only row of five stars. */
export function Stars({ value, className = 'size-4' }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${value} out of 5 stars`} role="img">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} aria-hidden="true"
          className={`${className} ${n <= value ? 'fill-amber-400 text-amber-400' : 'fill-stone-200 text-stone-200'}`} />
      ))}
    </span>
  )
}

const WORDS = ['', 'Poor', 'Not great', 'Okay', 'Good', 'Excellent']

/** Five radio buttons styled as stars, so keyboard and screen readers work like any radio group. */
export function StarInput({ value, onChange, name = 'rating' }) {
  const [hover, setHover] = useState(0)
  const shown = hover || value
  return (
    <div className="flex items-center gap-3">
      <div role="radiogroup" aria-label="Your rating" className="flex gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer" onMouseEnter={() => setHover(n)}>
            <input type="radio" name={name} value={n} checked={value === n} onChange={() => onChange(n)}
              className="peer sr-only" aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`} />
            <Star aria-hidden="true"
              className={`size-8 rounded transition peer-focus-visible:ring-4 peer-focus-visible:ring-orange-200 ${
                n <= shown ? 'fill-amber-400 text-amber-400' : 'fill-stone-200 text-stone-200 hover:fill-amber-200 hover:text-amber-200'}`} />
          </label>
        ))}
      </div>
      <span className="text-sm font-semibold text-stone-600" aria-live="polite">{WORDS[shown]}</span>
    </div>
  )
}
