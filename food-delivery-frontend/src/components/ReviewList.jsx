import { Star } from 'lucide-react'
import { useEffect, useState } from 'react'
import { restaurantApi } from '../api/services'
import { getErrorMessage } from '../utils/errors'
import { formatDate, formatRating } from '../utils/format'
import ErrorMessage from './ErrorMessage'
import { Stars } from './Rating'

const PAGE_SIZE = 5

/** Customer reviews for a restaurant, newest first, with "Show more". */
export default function ReviewList({ restaurant }) {
  const [pages, setPages] = useState(1)
  const [attempt, setAttempt] = useState(0)
  const key = `${restaurant.id}#${pages}#${attempt}`
  // Each "show more" loads one more page and appends it. Loading is derived from the key.
  const [result, setResult] = useState({ key: null, restaurantId: null, reviews: [], total: 0, error: '' })

  useEffect(() => {
    if (!restaurant.ratingCount) return undefined
    let active = true
    restaurantApi.reviews(restaurant.id, pages - 1, PAGE_SIZE)
      .then((page) => active && setResult((r) => ({
        key,
        restaurantId: restaurant.id,
        reviews: pages === 1 || r.restaurantId !== restaurant.id ? page.content : [...r.reviews, ...page.content],
        total: page.totalElements,
        error: '',
      })))
      .catch((err) => active && setResult((r) => ({ ...r, key, error: getErrorMessage(err) })))
    return () => { active = false }
  }, [restaurant.id, restaurant.ratingCount, pages, key])

  const loading = restaurant.ratingCount > 0 && result.key !== key
  const reviews = result.restaurantId === restaurant.id ? result.reviews : []

  return (
    <section aria-labelledby="reviews-title" className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="reviews-title" className="text-xl font-extrabold text-stone-900">Reviews</h2>
        {restaurant.ratingCount > 0 && (
          <p className="flex items-center gap-2 text-sm text-stone-600">
            <Star className="size-5 fill-amber-400 text-amber-400" aria-hidden="true" />
            <span className="text-lg font-extrabold text-stone-900">{formatRating(restaurant.averageRating)}</span>
            from {restaurant.ratingCount} {restaurant.ratingCount === 1 ? 'review' : 'reviews'}
          </p>
        )}
      </div>

      {!restaurant.ratingCount ? (
        <p className="card mt-4 p-6 text-sm text-stone-500">
          No reviews yet. Customers can rate their order after it is delivered.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          <ErrorMessage message={result.error} onRetry={() => setAttempt((a) => a + 1)} />
          {reviews.map((review) => (
            <article key={review.id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="flex size-9 items-center justify-center rounded-full bg-orange-100 text-sm font-bold text-orange-700" aria-hidden="true">
                    {review.customerName.charAt(0)}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-stone-900">{review.customerName}</p>
                    <p className="text-xs text-stone-500">{formatDate(review.createdAt)}</p>
                  </div>
                </div>
                <Stars value={review.rating} />
              </div>
              {review.comment && <p className="mt-3 text-sm text-stone-700">{review.comment}</p>}
            </article>
          ))}
          {loading && <div className="h-24 animate-pulse rounded-3xl bg-stone-200" aria-label="Loading reviews" />}
          {!loading && reviews.length < result.total && (
            <button type="button" className="btn-secondary w-full" onClick={() => setPages((p) => p + 1)}>
              Show more reviews
            </button>
          )}
        </div>
      )}
    </section>
  )
}
