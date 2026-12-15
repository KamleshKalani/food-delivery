import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ownerApi, restaurantApi } from '../../api/services'
import ErrorMessage from '../../components/ErrorMessage'
import FoodForm from '../../components/FoodForm'
import RestaurantForm from '../../components/RestaurantForm'
import Spinner from '../../components/Spinner'
import { useToast } from '../../context/ToastContext'
import { getErrorMessage } from '../../utils/errors'
import { formatPrice } from '../../utils/format'

export default function ManageRestaurant() {
  const { id } = useParams()
  const toast = useToast()
  const [restaurant, setRestaurant] = useState(null)
  const [categories, setCategories] = useState([])
  const [foods, setFoods] = useState([])
  const [error, setError] = useState('')
  const [editingDetails, setEditingDetails] = useState(false)
  const [editingFoodId, setEditingFoodId] = useState(null)
  const [showFoodForm, setShowFoodForm] = useState(false)
  const [newCategory, setNewCategory] = useState('')

  const load = useCallback(async () => {
    setError('')
    try {
      const [r, cats, fs] = await Promise.all([restaurantApi.get(id), ownerApi.categories(id), ownerApi.foods(id)])
      setRestaurant(r)
      setCategories(cats)
      setFoods(fs)
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  const run = async (action, successMessage) => {
    try {
      await action()
      if (successMessage) toast.success(successMessage)
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  // ----- details -----
  const saveDetails = async (body) => {
    const updated = await ownerApi.updateRestaurant(id, body)
    setRestaurant(updated)
    setEditingDetails(false)
    toast.success('Restaurant details saved')
  }

  // ----- categories -----
  const addCategory = (e) => {
    e.preventDefault()
    if (!newCategory.trim()) return
    run(async () => {
      const c = await ownerApi.createCategory(id, newCategory.trim())
      setCategories((list) => [...list, c].sort((a, b) => a.name.localeCompare(b.name)))
      setNewCategory('')
    }, 'Category added')
  }

  const renameCategory = (c) => {
    const name = window.prompt('New category name', c.name)
    if (!name || name.trim() === c.name) return
    run(async () => {
      const updated = await ownerApi.updateCategory(c.id, name.trim())
      setCategories((list) => list.map((x) => (x.id === updated.id ? updated : x)))
      setFoods((list) => list.map((f) => (f.categoryId === updated.id ? { ...f, categoryName: updated.name } : f)))
    }, 'Category renamed')
  }

  const deleteCategory = (c) => {
    if (!window.confirm(`Delete category "${c.name}"? Its dishes will move to "Other".`)) return
    run(async () => {
      await ownerApi.deleteCategory(c.id)
      setCategories((list) => list.filter((x) => x.id !== c.id))
      setFoods((list) => list.map((f) => (f.categoryId === c.id ? { ...f, categoryId: null, categoryName: null } : f)))
    }, 'Category deleted')
  }

  // ----- foods -----
  const createFood = async (body) => {
    const f = await ownerApi.createFood(id, body)
    setFoods((list) => [...list, f].sort((a, b) => a.name.localeCompare(b.name)))
    toast.success(`${f.name} added`)
  }

  const updateFood = async (foodId, body) => {
    const f = await ownerApi.updateFood(foodId, body)
    setFoods((list) => list.map((x) => (x.id === f.id ? f : x)))
    setEditingFoodId(null)
    toast.success(`${f.name} saved`)
  }

  const toggleAvailability = (f) => run(async () => {
    const updated = await ownerApi.setAvailability(f.id, !f.available)
    setFoods((list) => list.map((x) => (x.id === updated.id ? updated : x)))
  }, `${f.name} marked ${f.available ? 'sold out' : 'available'}`)

  const deleteFood = (f) => {
    if (!window.confirm(`Delete "${f.name}"? Past orders keep their record.`)) return
    run(async () => {
      await ownerApi.deleteFood(f.id)
      setFoods((list) => list.filter((x) => x.id !== f.id))
    }, `${f.name} deleted`)
  }

  if (error) return <div className="container-page py-10"><ErrorMessage message={error} onRetry={load} /></div>
  if (!restaurant) return <Spinner />

  return (
    <div className="container-page space-y-6 py-8">
      <div>
        <Link to="/owner" className="text-sm text-stone-500 hover:underline">← My restaurants</Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold text-stone-900">{restaurant.name}</h1>
          <div className="flex gap-2">
            <Link to={`/owner/restaurants/${id}/orders`} className="btn-primary btn-sm">Orders</Link>
            <Link to={`/restaurants/${id}`} className="btn-secondary btn-sm">View as customer</Link>
          </div>
        </div>
      </div>

      {/* Details */}
      <section className="card p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-stone-900">Details</h2>
          {!editingDetails && <button type="button" className="btn-secondary btn-sm" onClick={() => setEditingDetails(true)}>Edit</button>}
        </div>
        {editingDetails ? (
          <div className="mt-4">
            <RestaurantForm initial={restaurant} onSubmit={saveDetails} onCancel={() => setEditingDetails(false)} />
          </div>
        ) : (
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <div><dt className="text-stone-500">Cuisine</dt><dd>{restaurant.cuisineType || '—'}</dd></div>
            <div><dt className="text-stone-500">Phone</dt><dd>{restaurant.phone || '—'}</dd></div>
            <div className="sm:col-span-2"><dt className="text-stone-500">Address</dt>
              <dd>{[restaurant.address?.street, restaurant.address?.city, restaurant.address?.postalCode].filter(Boolean).join(', ')}</dd></div>
            {restaurant.description && <div className="sm:col-span-2"><dt className="text-stone-500">Description</dt><dd>{restaurant.description}</dd></div>}
          </dl>
        )}
      </section>

      {/* Categories */}
      <section className="card p-6">
        <h2 className="font-bold text-stone-900">Menu categories</h2>
        <form onSubmit={addCategory} className="mt-3 flex gap-2">
          <label htmlFor="new-cat" className="sr-only">New category</label>
          <input id="new-cat" className="input max-w-xs" placeholder="e.g. Burgers, Drinks" value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)} />
          <button type="submit" className="btn-primary">Add</button>
        </form>
        <ul className="mt-4 flex flex-wrap gap-2">
          {categories.length === 0 && <li className="text-sm text-stone-500">No categories yet. Dishes without one show under “Other”.</li>}
          {categories.map((c) => (
            <li key={c.id} className="flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 py-1 pr-1 pl-3 text-sm">
              {c.name}
              <button type="button" className="rounded-full px-2 text-stone-500 hover:bg-stone-200" onClick={() => renameCategory(c)} aria-label={`Rename ${c.name}`}>✎</button>
              <button type="button" className="rounded-full px-2 text-red-600 dark:text-red-400 hover:bg-red-100" onClick={() => deleteCategory(c)} aria-label={`Delete ${c.name}`}>✕</button>
            </li>
          ))}
        </ul>
      </section>

      {/* Foods */}
      <section className="card p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-stone-900">Dishes ({foods.length})</h2>
          {!showFoodForm && <button type="button" className="btn-primary btn-sm" onClick={() => setShowFoodForm(true)}>+ Add dish</button>}
        </div>

        {showFoodForm && (
          <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50/50 p-4">
            <FoodForm categories={categories} submitLabel="Add dish" onSubmit={createFood} onCancel={() => setShowFoodForm(false)} />
          </div>
        )}

        <div className="mt-4 divide-y divide-stone-100">
          {foods.length === 0 && <p className="py-4 text-sm text-stone-500">No dishes yet. Add your first dish above.</p>}
          {foods.map((f) => editingFoodId === f.id ? (
            <div key={f.id} className="py-4">
              <FoodForm initial={f} categories={categories} onSubmit={(body) => updateFood(f.id, body)} onCancel={() => setEditingFoodId(null)} />
            </div>
          ) : (
            <div key={f.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className={`font-semibold ${f.available ? 'text-stone-900' : 'text-stone-400 line-through'}`}>
                  {f.name} {f.vegetarian && <span className="ml-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 no-underline">VEG</span>}
                </p>
                <p className="text-sm text-stone-500">{f.categoryName || 'Other'} · {formatPrice(f.price)}</p>
              </div>
              <button type="button" onClick={() => toggleAvailability(f)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${f.available ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' : 'bg-stone-200 text-stone-700 hover:bg-stone-300'}`}>
                {f.available ? 'Available' : 'Sold out'}
              </button>
              <button type="button" className="btn-secondary btn-sm" onClick={() => setEditingFoodId(f.id)}>Edit</button>
              <button type="button" className="btn-ghost btn-sm text-red-600 dark:text-red-400" onClick={() => deleteFood(f)}>Delete</button>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
