// The restaurants page keeps its filters in the URL (?q=&cuisine=&city=&open=1&sort=&page=),
// so results can be shared and the back button works. Pages are 1-based in the URL, 0-based in the API.

export const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'rating', label: 'Top rated' },
  { value: 'delivery_time', label: 'Fastest delivery' },
  { value: 'name', label: 'Name (A–Z)' },
]

export function readQuery(searchParams) {
  const page = Number.parseInt(searchParams.get('page') || '1', 10)
  const sort = searchParams.get('sort')
  return {
    q: searchParams.get('q')?.trim() || '',
    cuisines: [...new Set(searchParams.getAll('cuisine').map((c) => c.trim()).filter(Boolean))],
    city: searchParams.get('city')?.trim() || '',
    openNow: searchParams.get('open') === '1',
    sort: SORT_OPTIONS.some((o) => o.value === sort) ? sort : 'recommended',
    page: Number.isFinite(page) && page > 0 ? page : 1,
  }
}

export function writeQuery(query) {
  const sp = new URLSearchParams()
  if (query.q) sp.set('q', query.q)
  query.cuisines.forEach((c) => sp.append('cuisine', c))
  if (query.city) sp.set('city', query.city)
  if (query.openNow) sp.set('open', '1')
  if (query.sort && query.sort !== 'recommended') sp.set('sort', query.sort)
  if (query.page > 1) sp.set('page', String(query.page))
  return sp
}

export function toApiParams(query, size) {
  return {
    q: query.q,
    cuisine: query.cuisines,
    city: query.city,
    openNow: query.openNow,
    sort: query.sort,
    page: query.page - 1,
    size,
  }
}

/** Number of filters the user has turned on (sort and page do not count). */
export function activeFilterCount(query) {
  return (query.q ? 1 : 0) + query.cuisines.length + (query.city ? 1 : 0) + (query.openNow ? 1 : 0)
}

/** Page numbers to show, with null for a gap: 1 … 4 5 6 … 10 */
export function pageList(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const pages = new Set([1, total, current - 1, current, current + 1])
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b)
  const out = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(null)
    out.push(p)
  })
  return out
}
