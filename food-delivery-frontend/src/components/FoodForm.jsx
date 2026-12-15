import { useState } from 'react'
import { getErrorMessage, getFieldErrors } from '../utils/errors'
import ErrorMessage from './ErrorMessage'

function toForm(food) {
  return {
    name: food?.name ?? '',
    description: food?.description ?? '',
    price: food?.price != null ? String(food.price) : '',
    imageUrl: food?.imageUrl ?? '',
    vegetarian: food?.vegetarian ?? false,
    categoryId: food?.categoryId != null ? String(food.categoryId) : '',
  }
}

/** Create / edit a dish. onSubmit receives the API request body. */
export default function FoodForm({ initial, categories, submitLabel = 'Save', onSubmit, onCancel }) {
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
        description: form.description.trim() || null,
        price: form.price === '' ? null : Number(form.price),
        imageUrl: form.imageUrl.trim() || null,
        vegetarian: form.vegetarian,
        categoryId: form.categoryId ? Number(form.categoryId) : null,
      })
      if (!initial) setForm(toForm(null))
    } catch (err) {
      setErrors(getFieldErrors(err))
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const fieldError = (key) => errors[key] && <p className="field-error">{errors[key]}</p>
  const idp = initial ? `f-${initial.id}` : 'f-new'

  return (
    <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-6" noValidate>
      <div className="sm:col-span-6"><ErrorMessage message={error} /></div>
      <div className="sm:col-span-3">
        <label className="label" htmlFor={`${idp}-name`}>Dish name *</label>
        <input id={`${idp}-name`} className="input" value={form.name} onChange={set('name')} required />
        {fieldError('name')}
      </div>
      <div className="sm:col-span-1">
        <label className="label" htmlFor={`${idp}-price`}>Price (Rs) *</label>
        <input id={`${idp}-price`} className="input" type="number" min="1" step="0.01" value={form.price} onChange={set('price')} required />
        {fieldError('price')}
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor={`${idp}-cat`}>Category</label>
        <select id={`${idp}-cat`} className="input" value={form.categoryId} onChange={set('categoryId')}>
          <option value="">Other (no category)</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="sm:col-span-3">
        <label className="label" htmlFor={`${idp}-desc`}>Description</label>
        <input id={`${idp}-desc`} className="input" value={form.description} onChange={set('description')} />
        {fieldError('description')}
      </div>
      <div className="sm:col-span-3">
        <label className="label" htmlFor={`${idp}-img`}>Image URL</label>
        <input id={`${idp}-img`} className="input" placeholder="https://…" value={form.imageUrl} onChange={set('imageUrl')} />
      </div>
      <label className="flex items-center gap-2 text-sm sm:col-span-6">
        <input type="checkbox" className="h-4 w-4 accent-orange-600" checked={form.vegetarian}
          onChange={(e) => setForm((f) => ({ ...f, vegetarian: e.target.checked }))} />
        Vegetarian
      </label>
      <div className="flex gap-2 sm:col-span-6">
        <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : submitLabel}</button>
        {onCancel && <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  )
}
