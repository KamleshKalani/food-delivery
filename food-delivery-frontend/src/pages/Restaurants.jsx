import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { restaurantApi } from '../api/services'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'
import RestaurantCard, { RestaurantCardSkeleton } from '../components/RestaurantCard'
import RestaurantsBanner from '../components/RestaurantsBanner'
import { getErrorMessage } from '../utils/errors'
import { activeFilterCount, pageList, readQuery, SORT_OPTIONS, toApiParams, writeQuery } from '../utils/restaurantQuery'

const PAGE_SIZE = 9
const CUISINES_SHOWN = 6

export default function Restaurants() {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = readQuery(searchParams)
  const [showFilters, setShowFilters] = useState(false)
  const [reload, setReload] = useState(0)

  // Results: loading is derived from the key, so the effect never sets state synchronously.
  const resultKey = `${writeQuery(query).toString()}#${reload}`
  const [result, setResult] = useState({ key: null, data: null, error: '' })
  useEffect(() => {
    let active = true
    restaurantApi.search(toApiParams(readQuery(new URLSearchParams(resultKey.split('#')[0])), PAGE_SIZE))
      .then((data) => active && setResult({ key: resultKey, data, error: '' }))
      .catch((err) => active && setResult((prev) => ({ key: resultKey, data: prev.data, error: getErrorMessage(err) })))
    return () => { active = false }
  }, [resultKey])
  const loading = result.key !== resultKey
  const page = result.data

  const [filters, setFilters] = useState(null)
  useEffect(() => {
    let active = true
    restaurantApi.filters().then((f) => active && setFilters(f)).catch(() => active && setFilters({ cuisines: [], cities: [], openNow: 0, total: 0, freeDelivery: 0, fastestDeliveryMinutes: null }))
    return () => { active = false }
  }, [])

  // Any filter change goes back to page 1; replace keeps typing in the search box out of the history.
  const update = (changes, { replace = false } = {}) =>
    setSearchParams(writeQuery({ ...query, page: 1, ...changes }), { replace })
  const clearAll = () => setSearchParams(writeQuery({ ...readQuery(new URLSearchParams()), sort: query.sort }))
  const toggleCuisine = (name) => {
    const has = query.cuisines.some((c) => c.toLowerCase() === name.toLowerCase())
    update({ cuisines: has ? query.cuisines.filter((c) => c.toLowerCase() !== name.toLowerCase()) : [...query.cuisines, name] })
  }
  const goToPage = (p) => {
    setSearchParams(writeQuery({ ...query, page: p }))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const activeCount = activeFilterCount(query)
  const pageOutOfRange = page && page.totalPages > 0 && query.page > page.totalPages

  return (
    <div className="container-page py-8 sm:py-10">
      <RestaurantsBanner filters={filters} showFastestCta={query.sort !== 'delivery_time'}
        onFastest={() => update({ sort: 'delivery_time', openNow: true })} />

      <div className="mt-8 grid gap-8 lg:grid-cols-[260px_1fr]">
        <div className="lg:hidden">
          <button type="button" className="btn-secondary w-full" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}
            aria-controls="filter-panel">
            <SlidersHorizontal className="h-4 w-4" /> {showFilters ? 'Hide filters' : 'Filters'}
            {activeCount > 0 && <span className="rounded-full brand-solid px-2 py-0.5 text-xs">{activeCount}</span>}
          </button>
        </div>

        <aside id="filter-panel" className={`${showFilters ? 'block' : 'hidden'} lg:block`}>
          <FilterPanel query={query} filters={filters} activeCount={activeCount} onUpdate={update}
            onToggleCuisine={toggleCuisine} onClear={clearAll} />
        </aside>

        <section aria-labelledby="results-title" className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 id="results-title" className="section-title">Restaurants</h1>
              <p className="mt-0.5 text-sm text-stone-500" aria-live="polite">
                {page ? `${page.totalElements} ${page.totalElements === 1 ? 'result' : 'results'}` : 'Loading…'}
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold text-stone-600">
              Sort by
              <select value={query.sort} onChange={(e) => update({ sort: e.target.value })}
                className="rounded-full border border-stone-200 bg-surface py-2 pr-8 pl-3.5 text-sm font-semibold text-stone-800 focus:ring-4 focus:ring-orange-100 focus:outline-none">
                {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
          </div>

          <ActiveChips query={query} onUpdate={update} onToggleCuisine={toggleCuisine} onClear={clearAll} />

          <div className="mt-5">
            <ErrorMessage message={loading ? '' : result.error} onRetry={() => setReload((r) => r + 1)} />
          </div>

          {!page && loading ? (
            <div className="mt-5 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((i) => <RestaurantCardSkeleton key={i} />)}
            </div>
          ) : pageOutOfRange ? (
            <div className="mt-5">
              <EmptyState title="This page does not exist">
                <button type="button" className="btn-primary mt-3" onClick={() => goToPage(1)}>Go to the first page</button>
              </EmptyState>
            </div>
          ) : page && page.content.length === 0 ? (
            <div className="mt-5">
              <EmptyState icon="🔍" title="No restaurants match these filters">
                Try removing a filter or searching for something else.
                {activeCount > 0 && <div><button type="button" className="btn-primary mt-4" onClick={clearAll}>Clear all filters</button></div>}
              </EmptyState>
            </div>
          ) : page ? (
            <div className={`mt-5 grid gap-6 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${loading ? 'opacity-50' : ''}`} aria-busy={loading}>
              {page.content.map((r) => <RestaurantCard key={r.id} restaurant={r} />)}
            </div>
          ) : null}

          {page && page.totalPages > 1 && !pageOutOfRange && (
            <Pagination current={query.page} total={page.totalPages} onChange={goToPage} />
          )}
        </section>
      </div>
    </div>
  )
}

function FilterPanel({ query, filters, activeCount, onUpdate, onToggleCuisine, onClear }) {
  // The box shows what the user types; the URL follows 300 ms later. If the URL changes for another
  // reason (Clear all, back button), the box follows it.
  const [text, setText] = useState(query.q)
  const [syncedQ, setSyncedQ] = useState(query.q)
  if (query.q !== syncedQ) {
    setSyncedQ(query.q)
    setText(query.q)
  }
  useEffect(() => {
    if (text.trim() === query.q) return undefined
    const t = setTimeout(() => onUpdate({ q: text.trim() }, { replace: true }), 300)
    return () => clearTimeout(t)
  }, [text, query.q, onUpdate])

  const [showAllCuisines, setShowAllCuisines] = useState(false)
  const cuisines = filters?.cuisines ?? []
  // Ticked cuisines always stay visible, even when they are past the first few.
  const visibleCuisines = showAllCuisines ? cuisines : cuisines.filter((c, i) =>
    i < CUISINES_SHOWN || query.cuisines.some((q) => q.toLowerCase() === c.name.toLowerCase()))

  return (
    <div className="card space-y-6 p-5 lg:sticky lg:top-24">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold text-stone-900">Filters</h2>
        {activeCount > 0 && (
          <button type="button" onClick={onClear} className="text-sm font-bold text-orange-600 hover:underline">Clear all</button>
        )}
      </div>

      <div className="relative">
        <label htmlFor="filter-search" className="sr-only">Search restaurants</label>
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" aria-hidden="true" />
        <input id="filter-search" type="search" value={text} onChange={(e) => setText(e.target.value)}
          placeholder="Name, cuisine or city" className="input pl-10" />
      </div>

      <label className="flex cursor-pointer items-center justify-between gap-3">
        <span>
          <span className="block text-sm font-bold text-stone-900">Open now</span>
          {filters && <span className="text-xs text-stone-500">{filters.openNow} open</span>}
        </span>
        <input type="checkbox" className="peer sr-only" checked={query.openNow} onChange={(e) => onUpdate({ openNow: e.target.checked })} />
        <span className="relative h-6 w-11 flex-none rounded-full bg-stone-200 transition peer-checked:bg-orange-500 peer-focus-visible:ring-4 peer-focus-visible:ring-orange-100 after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-surface after:shadow after:transition peer-checked:after:translate-x-5" aria-hidden="true" />
      </label>

      <fieldset>
        <legend className="mb-2 text-sm font-bold text-stone-900">Cuisine</legend>
        {!filters ? <FilterSkeleton /> : filters.cuisines.length === 0 ? (
          <p className="text-sm text-stone-500">No cuisines yet.</p>
        ) : (
          <ul className="space-y-1">
            {visibleCuisines.map((c) => {
              const checked = query.cuisines.some((q) => q.toLowerCase() === c.name.toLowerCase())
              return (
                <li key={c.name}>
                  <label className="flex cursor-pointer items-center gap-3 rounded-lg px-1 py-1.5 text-sm hover:bg-stone-50">
                    <input type="checkbox" checked={checked} onChange={() => onToggleCuisine(c.name)}
                      className="h-4 w-4 rounded accent-orange-500" />
                    <span className={`flex-1 ${checked ? 'font-bold text-stone-900' : 'text-stone-700'}`}>{c.name}</span>
                    <span className="text-xs text-stone-400">{c.count}</span>
                  </label>
                </li>
              )
            })}
          </ul>
        )}
        {filters && filters.cuisines.length > CUISINES_SHOWN && (
          <button type="button" onClick={() => setShowAllCuisines((v) => !v)} aria-expanded={showAllCuisines}
            className="mt-1 px-1 text-sm font-bold text-orange-600 hover:underline">
            {showAllCuisines ? 'Show less' : `Show ${filters.cuisines.length - CUISINES_SHOWN} more`}
          </button>
        )}
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-bold text-stone-900">City</legend>
        {!filters ? <FilterSkeleton /> : (
          <ul className="space-y-1">
            {[{ name: '', count: filters.total, label: 'All cities' }, ...filters.cities].map((c) => {
              const checked = query.city.toLowerCase() === c.name.toLowerCase()
              return (
                <li key={c.name || 'all'}>
                  <label className="flex cursor-pointer items-center gap-3 rounded-lg px-1 py-1.5 text-sm hover:bg-stone-50">
                    <input type="radio" name="city" checked={checked} onChange={() => onUpdate({ city: c.name })}
                      className="h-4 w-4 accent-orange-500" />
                    <span className={`flex-1 ${checked ? 'font-bold text-stone-900' : 'text-stone-700'}`}>{c.label || c.name}</span>
                    <span className="text-xs text-stone-400">{c.count}</span>
                  </label>
                </li>
              )
            })}
          </ul>
        )}
      </fieldset>
    </div>
  )
}

function FilterSkeleton() {
  return (
    <div className="space-y-2" aria-hidden="true">
      {[0, 1, 2].map((i) => <div key={i} className="h-5 animate-pulse rounded-full bg-stone-100" />)}
    </div>
  )
}

function ActiveChips({ query, onUpdate, onToggleCuisine, onClear }) {
  const chips = [
    ...(query.q ? [{ label: `“${query.q}”`, remove: () => onUpdate({ q: '' }) }] : []),
    ...query.cuisines.map((c) => ({ label: c, remove: () => onToggleCuisine(c) })),
    ...(query.city ? [{ label: query.city, remove: () => onUpdate({ city: '' }) }] : []),
    ...(query.openNow ? [{ label: 'Open now', remove: () => onUpdate({ openNow: false }) }] : []),
  ]
  if (chips.length === 0) return null
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <button key={chip.label} type="button" onClick={chip.remove} aria-label={`Remove filter ${chip.label}`}
          className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-700 ring-1 ring-orange-100 hover:bg-orange-100">
          {chip.label} <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      ))}
      {chips.length > 1 && (
        <button type="button" onClick={onClear} className="text-xs font-bold text-stone-500 hover:text-stone-800">Clear all</button>
      )}
    </div>
  )
}

function Pagination({ current, total, onChange }) {
  return (
    <nav className="mt-10 flex items-center justify-center gap-1.5" aria-label="Pagination">
      <button type="button" className="btn-icon" disabled={current <= 1} onClick={() => onChange(current - 1)} aria-label="Previous page">
        <ChevronLeft className="h-4 w-4" />
      </button>
      {pageList(current, total).map((p, i) => p === null ? (
        <span key={`gap-${i}`} className="px-1 text-stone-400">…</span>
      ) : (
        <button key={p} type="button" onClick={() => onChange(p)} aria-current={p === current ? 'page' : undefined}
          className={`h-10 min-w-10 rounded-full px-3 text-sm font-bold transition ${
            p === current ? 'brand-solid shadow-brand' : 'bg-surface text-stone-700 ring-1 ring-stone-200 hover:ring-orange-200'}`}>
          {p}
        </button>
      ))}
      <button type="button" className="btn-icon" disabled={current >= total} onClick={() => onChange(current + 1)} aria-label="Next page">
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  )
}
