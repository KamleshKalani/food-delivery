import {
  ArrowRight, LayoutGrid, Store,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { restaurantApi } from '../api/services'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'
import CategoryRow from '../components/CategoryRow'
import HomeHero from '../components/HomeHero'
import HowItWorks from '../components/HowItWorks'
import RestaurantCard, { RestaurantCardSkeleton } from '../components/RestaurantCard'
import { useAuth } from '../context/AuthContext'
import { cuisinePhoto } from '../utils/cuisines'
import { getErrorMessage } from '../utils/errors'

const POPULAR_COUNT = 6

/**
 * "All" card cover: a 2x2 collage of cuisine photos, so it reads as "everything" next to the photo cards.
 * Photos come from the end of the list so they do not repeat the cards right next to it.
 */
function AllCuisinesCollage({ cuisines }) {
  const photos = [...new Set(cuisines.map((c) => cuisinePhoto(c.name, 200)))].reverse().slice(0, 4)
  if (photos.length < 4) {
    return (
      <span className="flex h-full w-full items-center justify-center bg-orange-50 text-orange-500">
        <LayoutGrid className="h-10 w-10" aria-hidden="true" />
      </span>
    )
  }
  return (
    <span className="grid h-full w-full grid-cols-2 grid-rows-2 gap-0.5 bg-surface" data-testid="all-collage">
      {photos.map((src) => <img key={src} src={src} alt="" loading="lazy" className="h-full w-full object-cover" />)}
    </span>
  )
}

export default function Home() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [reload, setReload] = useState(0)
  // Loading is derived from the request number, so the effect only sets state when data arrives.
  const [result, setResult] = useState({ key: -1, restaurants: [], filters: null, error: '' })
  useEffect(() => {
    let active = true
    Promise.all([restaurantApi.search({ sort: 'recommended', size: POPULAR_COUNT }), restaurantApi.filters()])
      .then(([page, filters]) => active && setResult({ key: reload, restaurants: page.content, total: page.totalElements, filters, error: '' }))
      .catch((err) => active && setResult({ key: reload, restaurants: [], filters: null, error: getErrorMessage(err) }))
    return () => { active = false }
  }, [reload])
  const loading = result.key !== reload
  const { restaurants, filters, error } = result
  const cuisines = filters?.cuisines ?? []

  const submitSearch = (e) => {
    e.preventDefault()
    const q = query.trim()
    navigate(q ? `/restaurants?q=${encodeURIComponent(q)}` : '/restaurants')
  }

  return (
    <>
      <HomeHero query={query} setQuery={setQuery} onSubmit={submitSearch} cuisines={cuisines.map((c) => c.name)} />

      {cuisines.length > 0 && (
        <section className="container-page pt-4 pb-2" aria-labelledby="categories-title">
          <CategoryRow title="Popular categories" titleId="categories-title" action={<ViewAll to="/restaurants" />}>
            <CategoryCard label="All" count={filters.total} to="/restaurants">
              <AllCuisinesCollage cuisines={cuisines} />
            </CategoryCard>
            {cuisines.map((c) => (
              <CategoryCard key={c.name} label={c.name} count={c.count} to={`/restaurants?cuisine=${encodeURIComponent(c.name)}`}>
                <img src={cuisinePhoto(c.name, 400)} alt="" loading="lazy" className="h-full w-full object-cover" />
              </CategoryCard>
            ))}
          </CategoryRow>
        </section>
      )}

      <section className="container-page py-10" aria-labelledby="restaurants-title">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="restaurants-title" className="section-title">Popular restaurants</h2>
            {filters && filters.total > 0 && (
              <p className="mt-1 text-sm text-stone-500">{filters.openNow} of {filters.total} open now</p>
            )}
          </div>
          {result.total > restaurants.length && <ViewAll to="/restaurants" label={`View all ${result.total}`} />}
        </div>
        <ErrorMessage message={loading ? '' : error} onRetry={() => setReload((r) => r + 1)} />
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => <RestaurantCardSkeleton key={i} />)}
          </div>
        ) : !error && restaurants.length === 0 ? (
          <EmptyState title="No restaurants yet">Restaurant owners can sign up and add theirs.</EmptyState>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {restaurants.map((r) => <RestaurantCard key={r.id} restaurant={r} />)}
          </div>
        )}
      </section>

      <HowItWorks cuisines={cuisines.map((c) => c.name)} />

      {!user && (
        <section className="container-page pb-16">
          <div className="stay-dark relative overflow-hidden rounded-3xl bg-stone-900 px-6 py-10 text-white ring-white/10 sm:px-10 dark:ring-1">
            <div className="absolute -top-16 -right-16 h-56 w-56 rounded-full bg-orange-500/30 blur-2xl" aria-hidden="true" />
            <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 flex-none items-center justify-center rounded-2xl bg-orange-500">
                  <Store className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-xl font-extrabold sm:text-2xl">Own a restaurant?</h2>
                  <p className="mt-1 max-w-md text-stone-300">
                    List your menu, get new orders instantly and update customers live from one dashboard.
                  </p>
                </div>
              </div>
              <Link to="/register" className="btn-primary">Join as a restaurant <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
        </section>
      )}
    </>
  )
}

function ViewAll({ to, label = 'View all' }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1 text-sm font-bold text-orange-600 hover:gap-2 hover:underline">
      {label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  )
}

/** Same card language as RestaurantCard: full-bleed photo on top, bold name, a meta line with an icon. */
function CategoryCard({ label, count, to, children }) {
  // The list item wraps the link, so screen readers still announce it as a link
  return (
    <div role="listitem" className="w-40 flex-none snap-start sm:w-48">
      <Link to={to}
        className="card group block overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift focus-visible:ring-4 focus-visible:ring-orange-200 focus-visible:outline-none">
        <span className="block h-28 overflow-hidden bg-stone-100 sm:h-32">
          <span className="block h-full transition duration-500 group-hover:scale-105">{children}</span>
        </span>
        <span className="block px-4 pt-3 pb-4">
          <span className="block truncate font-bold text-stone-900 group-hover:text-orange-600">{label}</span>
          <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-stone-500">
            <Store className="size-3.5" aria-hidden="true" /> {count} {count === 1 ? 'place' : 'places'}
          </span>
        </span>
      </Link>
    </div>
  )
}
