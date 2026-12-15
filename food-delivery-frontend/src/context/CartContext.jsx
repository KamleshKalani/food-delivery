import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { cartApi } from '../api/services'
import { useAuth } from './AuthContext'

const CartContext = createContext(null)

const EMPTY_CART = { restaurantId: null, restaurantName: null, items: [], totalQuantity: 0, total: 0 }

/** Cart state for customers. Other roles always see an empty cart. */
export function CartProvider({ children }) {
  const { user } = useAuth()
  // Keyed by the customer's id, not just the role, so switching accounts always loads the new account's cart.
  const customerId = user?.role === 'CUSTOMER' ? user.id : null
  // The cart is stored with the id of the customer it belongs to, so another account's cart is never shown.
  const [state, setState] = useState({ owner: null, cart: EMPTY_CART })

  const refresh = useCallback(async () => {
    if (customerId === null) return
    try {
      setState({ owner: customerId, cart: await cartApi.get() })
    } catch {
      setState({ owner: customerId, cart: EMPTY_CART })
    }
  }, [customerId])

  useEffect(() => {
    refresh()
  }, [refresh])

  const setCart = useCallback((cart) => setState({ owner: customerId, cart }), [customerId])
  const add = useCallback(async (foodId, quantity = 1) => setCart(await cartApi.add(foodId, quantity)), [setCart])
  const update = useCallback(async (itemId, quantity) => setCart(await cartApi.update(itemId, quantity)), [setCart])
  const remove = useCallback(async (itemId) => setCart(await cartApi.remove(itemId)), [setCart])
  const clear = useCallback(async () => {
    await cartApi.clear()
    setCart(EMPTY_CART)
  }, [setCart])

  const cart = customerId !== null && state.owner === customerId ? state.cart : EMPTY_CART
  const value = useMemo(() => ({
    cart,
    refresh, add, update, remove, clear,
  }), [cart, refresh, add, update, remove, clear])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
