import { useState } from 'react'
import { getErrorMessage, getFieldErrors } from '../utils/errors'
import ErrorMessage from './ErrorMessage'

const EMPTY = {
  name: '', description: '', cuisineType: '', phone: '', imageUrl: '', street: '', city: '', postalCode: '',
  deliveryMinutes: '30', deliveryFee: '0', minimumOrder: '0',
}

function toForm(r) {
  if (!r) return EMPTY
  return {
    name: r.name ?? '', description: r.description ?? '', cuisineType: r.cuisineType ?? '',
    phone: r.phone ?? '', imageUrl: r.imageUrl ?? '',
    street: r.address?.street ?? '', city: r.address?.city ?? '', postalCode: r.address?.postalCode ?? '',
    deliveryMinutes: String(r.deliveryMinutes ?? 30), deliveryFee: String(Number(r.deliveryFee ?? 0)),
    minimumOrder: String(Number(r.minimumOrder ?? 0)),
  }
}

const blankToNull = (v) => (v.trim() === '' ? null : v.trim())
// Empty means "use the default" (30 min, free delivery, no minimum); the backend fills it in.
const toNumber = (v) => (String(v).trim() === '' ? null : Number(v))

/** Create / edit restaurant. onSubmit receives the API request body and should return a promise. */
export default function RestaurantForm({ initial, submitLabel = 'Save', onSubmit, onCancel }) {
  const [form, setForm] = useState(() => toForm(initial))
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setErrors({})
    try {
      await onSubmit({
        name: form.name,
        description: blankToNull(form.description),
        cuisineType: blankToNull(form.cuisineType),
        phone: blankToNull(form.phone),
        imageUrl: blankToNull(form.imageUrl),
        address: { street: form.street, city: form.city, postalCode: blankToNull(form.postalCode) },
        deliveryMinutes: toNumber(form.deliveryMinutes),
        deliveryFee: toNumber(form.deliveryFee),
        minimumOrder: toNumber(form.minimumOrder),
      })
    } catch (err) {
      setErrors(getFieldErrors(err))
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const fieldError = (key) => errors[key] && <p className="field-error">{errors[key]}</p>

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <div className="sm:col-span-2"><ErrorMessage message={error} /></div>
      <div>
        <label className="label" htmlFor="r-name">Name *</label>
        <input id="r-name" className="input" value={form.name} onChange={set('name')} required />
        {fieldError('name')}
      </div>
      <div>
        <label className="label" htmlFor="r-cuisine">Cuisine</label>
        <input id="r-cuisine" className="input" placeholder="Fast Food, BBQ, Chinese…" value={form.cuisineType} onChange={set('cuisineType')} />
        {fieldError('cuisineType')}
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="r-desc">Description</label>
        <textarea id="r-desc" className="input" rows={2} value={form.description} onChange={set('description')} />
        {fieldError('description')}
      </div>
      <div>
        <label className="label" htmlFor="r-phone">Phone</label>
        <input id="r-phone" className="input" placeholder="03001234567" value={form.phone} onChange={set('phone')} />
        {fieldError('phone')}
      </div>
      <div>
        <label className="label" htmlFor="r-image">Image URL</label>
        <input id="r-image" className="input" placeholder="https://…" value={form.imageUrl} onChange={set('imageUrl')} />
        {fieldError('imageUrl')}
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="r-street">Street address *</label>
        <input id="r-street" className="input" value={form.street} onChange={set('street')} required />
        {fieldError('address.street')}
      </div>
      <div>
        <label className="label" htmlFor="r-city">City *</label>
        <input id="r-city" className="input" value={form.city} onChange={set('city')} required />
        {fieldError('address.city')}
      </div>
      <div>
        <label className="label" htmlFor="r-postal">Postal code</label>
        <input id="r-postal" className="input" value={form.postalCode} onChange={set('postalCode')} />
        {fieldError('address.postalCode')}
      </div>
      <fieldset className="grid gap-4 rounded-2xl border border-stone-100 bg-stone-50/60 p-4 sm:col-span-2 sm:grid-cols-3">
        <legend className="px-1 text-sm font-bold text-stone-800">Delivery</legend>
        <div>
          <label className="label" htmlFor="r-minutes">Delivery time (minutes)</label>
          <input id="r-minutes" type="number" inputMode="numeric" min={10} max={180} step={5} className="input"
            value={form.deliveryMinutes} onChange={set('deliveryMinutes')} />
          {fieldError('deliveryMinutes')}
        </div>
        <div>
          <label className="label" htmlFor="r-fee">Delivery fee (Rs)</label>
          <input id="r-fee" type="number" inputMode="decimal" min={0} max={2000} step="any" className="input"
            value={form.deliveryFee} onChange={set('deliveryFee')} aria-describedby="r-fee-hint" />
          <p id="r-fee-hint" className="mt-1 text-xs text-stone-500">0 means free delivery.</p>
          {fieldError('deliveryFee')}
        </div>
        <div>
          <label className="label" htmlFor="r-min">Minimum order (Rs)</label>
          <input id="r-min" type="number" inputMode="decimal" min={0} max={50000} step="any" className="input"
            value={form.minimumOrder} onChange={set('minimumOrder')} aria-describedby="r-min-hint" />
          <p id="r-min-hint" className="mt-1 text-xs text-stone-500">Food total before the delivery fee. Smaller orders pay the difference as a small order fee. 0 means no minimum.</p>
          {fieldError('minimumOrder')}
        </div>
      </fieldset>
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : submitLabel}</button>
        {onCancel && <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  )
}
