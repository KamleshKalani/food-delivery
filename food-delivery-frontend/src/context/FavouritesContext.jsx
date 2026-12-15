import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { favouriteApi } from '../api/services'
import { getErrorMessage } from '../utils/errors'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'

const FavouritesContext = createContext(null)
const NONE = new Set()

/**
 * The ids of the customer's saved restaurants, so every heart button on the page agrees.
 * Toggling updates the hearts at once and rolls back if the server says no.
 */
export function FavouritesProvider({ children }) {
  const { user } = useAuth()
  const toast = useToast()
  const userId = user?.role === 'CUSTOMER' ? user.id : null
  // Keyed by user, so a different login never sees the previous user's hearts.
  const [state, setState] = useState({ userId: null, ids: NONE })

  useEffect(() => {
    if (!userId) return undefined
    let active = true
    favouriteApi.ids()
      .then((ids) => active && setState({ userId, ids: new Set(ids) }))
      .catch(() => active && setState({ userId, ids: NONE }))
    return () => { active = false }
  }, [userId])

  const ids = userId && state.userId === userId ? state.ids : NONE

  const setOne = useCallback((restaurantId, saved) => setState((s) => {
    const next = new Set(s.ids)
    if (saved) next.add(restaurantId)
    else next.delete(restaurantId)
    return { ...s, ids: next }
  }), [])

  const toggle = useCallback(async (restaurant) => {
    const saved = ids.has(restaurant.id)
    setOne(restaurant.id, !saved)
    try {
      if (saved) await favouriteApi.remove(restaurant.id)
      else await favouriteApi.add(restaurant.id)
    } catch (err) {
      setOne(restaurant.id, saved)
      toast.error(getErrorMessage(err, 'Could not update favourites'))
    }
  }, [ids, setOne, toast])

  const value = useMemo(() => ({
    enabled: Boolean(userId),
    isFavourite: (id) => ids.has(id),
    toggle,
  }), [userId, ids, toggle])

  return <FavouritesContext.Provider value={value}>{children}</FavouritesContext.Provider>
}

const DISABLED = { enabled: false, isFavourite: () => false, toggle: async () => {} }

/** Outside the provider (e.g. small component tests) hearts are simply hidden. */
// eslint-disable-next-line react-refresh/only-export-components
export function useFavourites() {
  return useContext(FavouritesContext) ?? DISABLED
}
