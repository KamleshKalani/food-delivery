import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { orderApi } from '../api/services'
import { useToast } from '../context/ToastContext'
import { getErrorMessage } from '../utils/errors'
import ErrorMessage from './ErrorMessage'
import { StarInput, Stars } from './Rating'

const MAX_COMMENT = 500

/** Rating form for a delivered order, or the customer's rating once given. */
export default function RateOrder({ order, onRated }) {
  const toast = useToast()
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const { hash } = useLocation()
  const formRef = useRef(null)

  // "Rate order" on My orders links to #rate; the form only exists after the order loads, so scroll here.
  useEffect(() => {
    if (hash === '#rate' && order.reviewable) formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [hash, order.reviewable])

  if (order.review) {
    return (
      <section className="card p-5 sm:p-6" aria-labelledby="your-review-title">
        <h2 id="your-review-title" className="text-lg font-bold text-stone-900">Your rating</h2>
        <div className="mt-2"><Stars value={order.review.rating} className="size-5" /></div>
        {order.review.comment && <p className="mt-2 text-sm text-stone-700">“{order.review.comment}”</p>}
        <p className="mt-2 text-xs text-stone-500">Thanks! Your review helps other customers.</p>
      </section>
    )
  }
  if (!order.reviewable) return null

  const submit = async (e) => {
    e.preventDefault()
    if (!rating) {
      setError('Choose a rating from 1 to 5 stars.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const updated = await orderApi.review(order.id, rating, comment.trim())
      toast.success('Thanks for rating your order!')
      onRated(updated)
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save your rating'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section id="rate" ref={formRef} className="card scroll-mt-24 border-orange-200 bg-orange-50/40 p-5 sm:p-6" aria-labelledby="rate-title">
      <h2 id="rate-title" className="text-lg font-bold text-stone-900">How was your order from {order.restaurantName}?</h2>
      <p className="mt-1 text-sm text-stone-500">Your rating appears on the restaurant page with your first name.</p>
      <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
        <StarInput value={rating} onChange={(n) => { setRating(n); setError('') }} />
        <div>
          <label htmlFor="review-comment" className="label">Comment <span className="font-normal text-stone-400">(optional)</span></label>
          <textarea id="review-comment" className="input min-h-24" maxLength={MAX_COMMENT} value={comment}
            onChange={(e) => setComment(e.target.value)} placeholder="What did you like? What could be better?" />
          <p className="mt-1 text-right text-xs text-stone-400">{comment.length}/{MAX_COMMENT}</p>
        </div>
        <ErrorMessage message={error} />
        <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Submit rating'}</button>
      </form>
    </section>
  )
}
