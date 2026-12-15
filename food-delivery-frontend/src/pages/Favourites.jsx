import { Heart } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { favouriteApi } from '../api/services'
import ErrorMessage from '../components/ErrorMessage'
import RestaurantCard, { RestaurantCardSkeleton } from '../components/RestaurantCard'
import { useFavourites } from '../context/FavouritesContext'
import { getErrorMessage } from '../utils/errors'

export default function Favourites() {
  const { isFavourite } = useFavourites()
  const [reload, setReload] = useState(0)
  const [result, setResult] = useState({ key: null, restaurants: [], error: '' })

  useEffect(() => {
    let active = true
    favouriteApi.list()
      .then((restaurants) => active && setResult({ key: reload, restaurants, error: '' }))
      .catch((err) => active && setResult({ key: reload, restaurants: [], error: getErrorMessage(err) }))
    return () => { active = false }
  }, [reload])

  const loading = result.key !== reload
  // A heart turned off on this page hides the card at once, without reloading the list.
  const restaurants = result.restaurants.filter((r) => isFavourite(r.id))

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">Favourites</h1>
      <p className="mt-1 text-sm text-stone-500">Restaurants you saved with the heart button.</p>

      <div className="mt-6">
        <ErrorMessage message={result.error} onRetry={() => setReload((r) => r + 1)} />
        {loading && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => <RestaurantCardSkeleton key={i} />)}
          </div>
        )}
        {!loading && !result.error && restaurants.length === 0 && (
          <div className="card flex flex-col items-center px-6 py-14 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-rose-50">
              <Heart className="size-6 text-rose-500" aria-hidden="true" />
            </span>
            <h2 className="mt-3 text-lg font-semibold text-stone-900">No favourites yet</h2>
            <p className="mt-1 text-sm text-stone-500">Tap the heart on a restaurant to find it here quickly.</p>
            <Link to="/restaurants" className="btn-primary mt-4">Browse restaurants</Link>
          </div>
        )}
        {!loading && restaurants.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {restaurants.map((r) => <RestaurantCard key={r.id} restaurant={r} />)}
          </div>
        )}
      </div>
    </div>
  )
}
