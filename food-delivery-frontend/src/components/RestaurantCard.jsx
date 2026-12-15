import { Bike, Clock, MapPin } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { deliveryFeeLabel } from '../utils/format'
import FavouriteButton from './FavouriteButton'
import { RatingBadge } from './Rating'

const GRADIENTS = [
  'from-orange-400 to-rose-500',
  'from-amber-400 to-orange-600',
  'from-emerald-400 to-teal-600',
  'from-sky-400 to-indigo-500',
  'from-fuchsia-400 to-purple-600',
]

/** Restaurant photo, or a coloured cover with its first letter when there is no photo or it fails to load. */
export function RestaurantCover({ restaurant, className = 'h-44' }) {
  const [failedUrl, setFailedUrl] = useState(null)
  const url = restaurant.imageUrl

  if (url && failedUrl !== url) {
    return (
      <img src={url} alt="" loading="lazy" onError={() => setFailedUrl(url)}
        className={`${className} w-full bg-stone-200 object-cover`} />
    )
  }
  const gradient = GRADIENTS[restaurant.id % GRADIENTS.length]
  return (
    <div className={`${className} flex w-full items-center justify-center bg-linear-to-br ${gradient}`}>
      <span className="text-5xl font-black text-white/90">{restaurant.name.charAt(0).toUpperCase()}</span>
    </div>
  )
}

export function OpenBadge({ open, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold shadow-sm ${
      open ? 'bg-surface/95 text-emerald-700' : 'bg-stone-900/80 text-stone-50'} ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${open ? 'bg-emerald-500' : 'bg-stone-400'}`} aria-hidden="true" />
      {open ? 'Open' : 'Closed'}
    </span>
  )
}

/** Delivery time and fee, e.g. "30 min · Free delivery". */
export function DeliveryMeta({ restaurant, className = '' }) {
  return (
    <span className={`inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-stone-500 ${className}`}>
      <span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden="true" /> {restaurant.deliveryMinutes ?? 30} min</span>
      <span className="inline-flex items-center gap-1"><Bike className="size-3.5" aria-hidden="true" /> {deliveryFeeLabel(restaurant.deliveryFee)}</span>
    </span>
  )
}

/**
 * One line of description. When it is cut off, hovering it (or focusing the card) opens the full text
 * in a panel over the card, so the grid never shifts. The panel repeats visible text, so it is aria-hidden.
 */
function CardDescription({ text }) {
  const ref = useRef(null)
  const [truncated, setTruncated] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    // Fires once on observe and again whenever the card width changes.
    const observer = new ResizeObserver(() => setTruncated(el.scrollHeight > el.clientHeight + 1))
    observer.observe(el)
    return () => observer.disconnect()
  }, [text])

  return (
    <div className="group/desc relative mt-1">
      <p ref={ref} className="line-clamp-1 text-sm text-stone-500">{text}</p>
      {truncated && (
        <div aria-hidden="true" data-testid="description-full"
          className="pointer-events-none invisible absolute -inset-x-2.5 -top-2 z-10 translate-y-1 rounded-xl bg-surface px-2.5 py-2 text-sm leading-relaxed text-stone-600 opacity-0 shadow-lift ring-1 ring-stone-100 dark:bg-stone-100 dark:ring-stone-200 transition duration-200 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover/desc:visible group-hover/desc:translate-y-0 group-hover/desc:opacity-100 motion-reduce:transition-none">
          {text}
        </div>
      )}
    </div>
  )
}

export default function RestaurantCard({ restaurant }) {
  // The heart sits beside the link, not inside it: a button inside a link is invalid HTML.
  return (
    <div className="card group relative overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <Link to={`/restaurants/${restaurant.id}`} className="block focus-visible:outline-none">
        <div className="relative overflow-hidden">
          <div className={`transition duration-500 group-hover:scale-105 ${restaurant.open ? '' : 'grayscale'}`}>
            <RestaurantCover restaurant={restaurant} />
          </div>
          <OpenBadge open={restaurant.open} className="absolute top-3 left-3" />
        </div>
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-lg font-bold text-stone-900 group-hover:text-orange-600">{restaurant.name}</h3>
            <RatingBadge average={restaurant.averageRating} count={restaurant.ratingCount} className="mt-1 shrink-0" />
          </div>
          {restaurant.description && <CardDescription text={restaurant.description} />}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
            {restaurant.cuisineType && (
              <span className="rounded-full bg-orange-50 px-2.5 py-1 text-orange-700">{restaurant.cuisineType}</span>
            )}
            {restaurant.address?.city && (
              <span className="inline-flex items-center gap-1 text-stone-500">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {restaurant.address.city}
              </span>
            )}
          </div>
          <DeliveryMeta restaurant={restaurant} className="mt-3 border-t border-stone-100 pt-3" />
        </div>
      </Link>
      <FavouriteButton restaurant={restaurant} className="absolute top-3 right-3" />
    </div>
  )
}

export function RestaurantCardSkeleton() {
  return (
    <div className="card overflow-hidden" aria-hidden="true">
      <div className="h-44 animate-pulse bg-stone-200" />
      <div className="space-y-3 p-5">
        <div className="h-5 w-2/3 animate-pulse rounded-full bg-stone-200" />
        <div className="h-4 w-full animate-pulse rounded-full bg-stone-100" />
        <div className="h-6 w-1/3 animate-pulse rounded-full bg-stone-100" />
      </div>
    </div>
  )
}
