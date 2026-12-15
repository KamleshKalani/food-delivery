import { Heart } from 'lucide-react'
import { useFavourites } from '../context/FavouritesContext'

/** Heart toggle for customers. Renders nothing for guests, owners and admins. */
export default function FavouriteButton({ restaurant, className = '' }) {
  const { enabled, isFavourite, toggle } = useFavourites()
  if (!enabled) return null
  const saved = isFavourite(restaurant.id)
  return (
    <button type="button" aria-pressed={saved}
      aria-label={saved ? `Remove ${restaurant.name} from favourites` : `Save ${restaurant.name} to favourites`}
      onClick={(e) => {
        e.preventDefault() // the button often sits inside a card link
        e.stopPropagation()
        toggle(restaurant)
      }}
      className={`flex size-9 items-center justify-center rounded-full bg-surface/95 shadow-sm backdrop-blur transition hover:scale-110 focus-visible:ring-4 focus-visible:ring-orange-200 focus-visible:outline-none ${className}`}>
      <Heart className={`size-4.5 ${saved ? 'fill-rose-500 text-rose-500' : 'text-stone-600'}`} aria-hidden="true" />
    </button>
  )
}
