import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ownerApi } from '../../api/services'
import EmptyState from '../../components/EmptyState'
import ErrorMessage from '../../components/ErrorMessage'
import { RestaurantCover } from '../../components/RestaurantCard'
import RestaurantForm from '../../components/RestaurantForm'
import Spinner from '../../components/Spinner'
import { useToast } from '../../context/ToastContext'
import { getErrorMessage } from '../../utils/errors'

export default function OwnerDashboard() {
  const toast = useToast()
  const [restaurants, setRestaurants] = useState(null)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [toggling, setToggling] = useState(null)

  const load = useCallback(async () => {
    setError('')
    try {
      setRestaurants(await ownerApi.myRestaurants())
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const create = async (body) => {
    const created = await ownerApi.createRestaurant(body)
    setRestaurants((list) => [...(list ?? []), created])
    setShowForm(false)
    toast.success(`${created.name} created. Now add your menu.`)
  }

  const toggleOpen = async (r) => {
    setToggling(r.id)
    try {
      const updated = await ownerApi.setOpen(r.id, !r.open)
      setRestaurants((list) => list.map((x) => (x.id === updated.id ? updated : x)))
      toast.success(`${updated.name} is now ${updated.open ? 'open' : 'closed'}`)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setToggling(null)
    }
  }

  return (
    <div className="container-page py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900">My restaurants</h1>
          <p className="text-sm text-stone-500">Manage menus, opening status and incoming orders.</p>
        </div>
        {!showForm && <button type="button" className="btn-primary" onClick={() => setShowForm(true)}>+ Add restaurant</button>}
      </div>

      {showForm && (
        <div className="card mt-6 p-6">
          <h2 className="mb-4 font-bold text-stone-900">New restaurant</h2>
          <RestaurantForm submitLabel="Create restaurant" onSubmit={create} onCancel={() => setShowForm(false)} />
        </div>
      )}

      <div className="mt-6">
        <ErrorMessage message={error} onRetry={load} />
        {!restaurants && !error && <Spinner />}
        {restaurants?.length === 0 && !showForm && (
          <EmptyState icon="🏪" title="You have no restaurants yet">
            <button type="button" className="btn-primary mt-3" onClick={() => setShowForm(true)}>Add your first restaurant</button>
          </EmptyState>
        )}
        <div className="grid gap-5 md:grid-cols-2">
          {restaurants?.map((r) => (
            <article key={r.id} className="card overflow-hidden">
              <RestaurantCover restaurant={r} className="h-28" />
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-stone-900">{r.name}</h2>
                    <p className="text-sm text-stone-500">{[r.cuisineType, r.address?.city].filter(Boolean).join(' · ')}</p>
                  </div>
                  <button type="button" onClick={() => toggleOpen(r)} disabled={toggling === r.id}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${r.open ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' : 'bg-stone-200 text-stone-700 hover:bg-stone-300'}`}
                    title="Click to toggle">
                    {r.open ? '● Open' : '○ Closed'}
                  </button>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link to={`/owner/restaurants/${r.id}/orders`} className="btn-primary btn-sm">Orders</Link>
                  <Link to={`/owner/restaurants/${r.id}`} className="btn-secondary btn-sm">Menu & details</Link>
                  <Link to={`/restaurants/${r.id}`} className="btn-ghost btn-sm">View as customer</Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  )
}
