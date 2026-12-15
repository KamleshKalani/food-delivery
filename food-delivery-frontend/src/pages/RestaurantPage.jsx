import { ArrowRight, Bike, ChevronLeft, Clock, Leaf, MapPin, Phone, Plus, Search, Settings, ShoppingBag, Star, UtensilsCrossed } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { restaurantApi } from '../api/services'
import CartPanel from '../components/CartPanel'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import FavouriteButton from '../components/FavouriteButton'
import ErrorMessage from '../components/ErrorMessage'
import FoodImage from '../components/FoodImage'
import QuantityStepper from '../components/QuantityStepper'
import { OpenBadge, RestaurantCover } from '../components/RestaurantCard'
import ReviewList from '../components/ReviewList'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import useCartActions from '../hooks/useCartActions'
import { getErrorMessage } from '../utils/errors'
import { deliveryFeeLabel, formatPrice, formatRating } from '../utils/format'

const MAX_QUANTITY = 50 // same as the backend's CartLimits.MAX_QUANTITY

const sectionId = (section) => `menu-${section.categoryId ?? 'other'}`

export default function RestaurantPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const actions = useCartActions()
  const toast = useToast()
  const { cart } = actions
  const [reload, setReload] = useState(0)
  const [clearOpen, setClearOpen] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [menuSearch, setMenuSearch] = useState('')

  // Loading is derived from the request key, so the effect only sets state when data arrives.
  const key = `${id}#${reload}`
  const [result, setResult] = useState({ key: null, menu: null, error: '' })
  useEffect(() => {
    let active = true
    restaurantApi.menu(id)
      .then((menu) => active && setResult({ key, menu, error: '' }))
      .catch((err) => active && setResult({ key, menu: null, error: getErrorMessage(err) }))
    return () => { active = false }
  }, [id, key])
  const loading = result.key !== key
  const menu = loading ? null : result.menu

  const sections = useMemo(() => {
    if (!menu) return []
    const term = menuSearch.trim().toLowerCase()
    if (!term) return menu.sections
    return menu.sections
      .map((s) => ({ ...s, foods: s.foods.filter((f) => `${f.name} ${f.description ?? ''}`.toLowerCase().includes(term)) }))
      .filter((s) => s.foods.length > 0)
  }, [menu, menuSearch])

  const activeSection = useScrollSpy(sections.map(sectionId))

  if (loading) return <PageSkeleton />
  if (result.error) return <div className="container-page py-10"><ErrorMessage message={result.error} onRetry={() => setReload((r) => r + 1)} /></div>

  const { restaurant } = menu
  const isCustomer = user?.role === 'CUSTOMER'
  const isMine = user?.role === 'RESTAURANT_OWNER' && user.id === restaurant.ownerId
  const cartIsHere = cart.restaurantId === restaurant.id && cart.totalQuantity > 0
  const dishCount = menu.sections.reduce((n, s) => n + s.foods.length, 0)

  const handleClear = async () => {
    setClearing(true)
    try {
      await actions.clear()
      setClearOpen(false)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not clear the cart'))
    } finally {
      setClearing(false)
    }
  }

  return (
    <div className={`container-page py-6 sm:py-8 ${cartIsHere ? 'pb-28 lg:pb-8' : ''}`}>
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl shadow-soft">
        <RestaurantCover restaurant={restaurant} className="h-56 sm:h-72" />
        <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/25 to-transparent" aria-hidden="true" />
        <Link to="/restaurants" className="absolute top-4 left-4 btn-icon border-0 bg-surface/90 backdrop-blur" aria-label="All restaurants">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <FavouriteButton restaurant={restaurant} className="absolute top-4 right-4" />
        <div className="stay-dark absolute inset-x-0 bottom-0 p-5 text-white sm:p-8">
          <OpenBadge open={restaurant.open} />
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">{restaurant.name}</h1>
          {restaurant.description && <p className="mt-1 max-w-2xl text-stone-200">{restaurant.description}</p>}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <InfoChip icon={Star}>
          {restaurant.ratingCount > 0
            ? <a href="#reviews-title" className="hover:underline">{formatRating(restaurant.averageRating)} · {restaurant.ratingCount} {restaurant.ratingCount === 1 ? 'review' : 'reviews'}</a>
            : 'New'}
        </InfoChip>
        <InfoChip icon={Clock}>{restaurant.deliveryMinutes} min</InfoChip>
        <InfoChip icon={Bike}>{deliveryFeeLabel(restaurant.deliveryFee)}</InfoChip>
        {Number(restaurant.minimumOrder) > 0 && <InfoChip icon={ShoppingBag}>Min. order {formatPrice(restaurant.minimumOrder)}</InfoChip>}
        {restaurant.cuisineType && <InfoChip icon={UtensilsCrossed}>{restaurant.cuisineType}</InfoChip>}
        {restaurant.address && (
          <InfoChip icon={MapPin}>{[restaurant.address.street, restaurant.address.city].filter(Boolean).join(', ')}</InfoChip>
        )}
        {restaurant.phone && <InfoChip icon={Phone}><a href={`tel:${restaurant.phone}`} className="hover:underline">{restaurant.phone}</a></InfoChip>}
        <InfoChip>{dishCount} {dishCount === 1 ? 'dish' : 'dishes'}</InfoChip>
        {isMine && (
          <Link to={`/owner/restaurants/${restaurant.id}`} className="btn-dark btn-sm ml-auto"><Settings className="h-3.5 w-3.5" /> Manage this restaurant</Link>
        )}
      </div>

      {!restaurant.open && (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
          This restaurant is closed right now. You can browse the menu but cannot order.
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          {/* Category tabs + menu search, sticky under the navbar */}
          {menu.sections.length > 0 && (
            <div className="sticky top-16 z-20 -mx-4 border-b border-stone-100 bg-cream/95 px-4 py-3 backdrop-blur sm:top-18 sm:mx-0 sm:rounded-2xl sm:border-0 sm:px-0">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <nav className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-0.5" aria-label="Menu sections">
                  {sections.map((s) => (
                    <a key={sectionId(s)} href={`#${sectionId(s)}`}
                      aria-current={activeSection === sectionId(s) ? 'true' : undefined}
                      className={`flex-none rounded-full px-4 py-2 text-sm font-bold whitespace-nowrap transition ${
                        activeSection === sectionId(s) ? 'bg-stone-900 text-stone-50' : 'bg-surface text-stone-600 ring-1 ring-stone-200 hover:ring-orange-200'}`}>
                      {s.name} <span className="opacity-60">{s.foods.length}</span>
                    </a>
                  ))}
                </nav>
                <div className="relative sm:w-56">
                  <label htmlFor="menu-search" className="sr-only">Search the menu</label>
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" aria-hidden="true" />
                  <input id="menu-search" type="search" value={menuSearch} onChange={(e) => setMenuSearch(e.target.value)}
                    placeholder="Search the menu" className="input rounded-full py-2 pl-10" />
                </div>
              </div>
            </div>
          )}

          <div className="mt-4 space-y-10">
            {menu.sections.length === 0 && (
              <EmptyState title="No dishes yet">This restaurant has not added its menu.</EmptyState>
            )}
            {menu.sections.length > 0 && sections.length === 0 && (
              <EmptyState icon="🔍" title={`No dishes match “${menuSearch.trim()}”`}>
                <button type="button" className="btn-secondary mt-3" onClick={() => setMenuSearch('')}>Show the full menu</button>
              </EmptyState>
            )}
            {sections.map((section) => (
              <section key={sectionId(section)} id={sectionId(section)} className="scroll-mt-40" aria-labelledby={`${sectionId(section)}-title`}>
                <h2 id={`${sectionId(section)}-title`} className="mb-4 text-xl font-extrabold text-stone-900">{section.name}</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  {section.foods.map((food) => (
                    <DishCard key={food.id} food={food} restaurant={restaurant} user={user} isCustomer={isCustomer} actions={actions} />
                  ))}
                </div>
              </section>
            ))}
          </div>

          <ReviewList restaurant={restaurant} />
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <CartPanel restaurant={restaurant} user={user} maxQuantity={MAX_QUANTITY}
              actions={{ ...actions, onClearRequest: () => setClearOpen(true) }} />
          </div>
        </aside>
      </div>

      {/* Mobile: cart bar at the bottom */}
      {cartIsHere && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-100 bg-surface/95 p-3 backdrop-blur lg:hidden">
          <Link to="/cart" className="btn-primary w-full justify-between rounded-2xl px-5 py-3.5">
            <span>{cart.totalQuantity} {cart.totalQuantity === 1 ? 'item' : 'items'} · {formatPrice(cart.total)}</span>
            <span className="inline-flex items-center gap-1">View cart <ArrowRight className="h-4 w-4" /></span>
          </Link>
        </div>
      )}

      <ConfirmDialog open={Boolean(actions.conflict)} title="Start a new cart?" confirmLabel="Clear cart and add"
        busy={actions.replacing} onConfirm={actions.confirmReplace} onCancel={actions.cancelReplace}>
        Your cart has food from <strong>{cart.restaurantName}</strong>. A cart can hold dishes from one restaurant.
        Clear it and add <strong>{actions.conflict?.name}</strong>?
      </ConfirmDialog>

      <ConfirmDialog open={clearOpen} title="Clear your cart?" confirmLabel="Clear cart" busy={clearing}
        onConfirm={handleClear} onCancel={() => setClearOpen(false)}>
        All {cart.totalQuantity} items will be removed.
      </ConfirmDialog>
    </div>
  )
}

function DishCard({ food, restaurant, user, isCustomer, actions }) {
  const item = actions.itemFor(food.id)
  const busy = actions.isBusy(food.id)
  const canOrder = isCustomer && restaurant.open

  return (
    <article className="card flex gap-4 p-4 transition hover:shadow-lift">
      <FoodImage src={food.imageUrl} className="h-24 w-24 sm:h-28 sm:w-28" />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold text-stone-900">{food.name}</h3>
          {food.vegetarian && (
            <span className="inline-flex flex-none items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700" title="Vegetarian">
              <Leaf className="h-3 w-3" aria-hidden="true" /> Veg
            </span>
          )}
        </div>
        {food.description && <p className="mt-1 line-clamp-2 text-sm text-stone-500">{food.description}</p>}
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="text-base font-extrabold text-stone-900">{formatPrice(food.price)}</span>
          {canOrder && (item ? (
            <QuantityStepper quantity={item.quantity} max={MAX_QUANTITY} label={food.name} busy={busy}
              onIncrease={() => actions.increase(item)} onDecrease={() => actions.decrease(item)} />
          ) : (
            <button type="button" onClick={() => actions.addFood(food)} disabled={busy}
              className="btn-primary btn-sm h-9 px-4" aria-label={`Add ${food.name} to cart`}>
              <Plus className="h-4 w-4" /> {busy ? 'Adding…' : 'Add'}
            </button>
          ))}
          {!user && restaurant.open && (
            <Link to="/login" state={{ from: `/restaurants/${restaurant.id}` }} className="btn-primary btn-sm h-9 px-4"
              aria-label={`Log in to add ${food.name}`}>
              <Plus className="h-4 w-4" /> Add
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}

function InfoChip({ icon: Icon, children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 font-semibold text-stone-700 shadow-soft">
      {Icon && <Icon className="h-4 w-4 text-orange-500" aria-hidden="true" />} {children}
    </span>
  )
}

/** Id of the menu section nearest the top of the screen (for highlighting its tab). */
function useScrollSpy(ids) {
  const [active, setActive] = useState(null)
  const idsKey = ids.join(',')
  const visible = useRef(new Map())

  useEffect(() => {
    if (!idsKey || typeof IntersectionObserver === 'undefined') return undefined
    const list = idsKey.split(',')
    visible.current = new Map()
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((e) => visible.current.set(e.target.id, e.isIntersecting))
      const first = list.find((id) => visible.current.get(id))
      if (first) setActive(first)
    }, { rootMargin: '-160px 0px -55% 0px' })
    list.forEach((id) => { const el = document.getElementById(id); if (el) observer.observe(el) })
    return () => observer.disconnect()
  }, [idsKey])

  return active && ids.includes(active) ? active : ids[0]
}

function PageSkeleton() {
  return (
    <div className="container-page py-8" aria-busy="true" aria-label="Loading menu">
      <div className="h-56 animate-pulse rounded-3xl bg-stone-200 sm:h-72" />
      <div className="mt-4 flex gap-2">{[0, 1, 2].map((i) => <div key={i} className="h-8 w-28 animate-pulse rounded-full bg-stone-200" />)}</div>
      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:w-[calc(100%-372px)]">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-32 animate-pulse rounded-3xl bg-stone-100" />)}
      </div>
    </div>
  )
}
