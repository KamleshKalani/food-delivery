import { useCallback, useState } from 'react'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { getErrorMessage } from '../utils/errors'

/**
 * Cart actions for menu and cart screens: add a dish, change quantity, remove, and the
 * "your cart has food from another restaurant" flow (the API answers 409 for that).
 * `isBusy(foodId)` is true while a request for that dish is running, so buttons can't double-fire.
 */
export default function useCartActions() {
  const { cart, add, update, remove, clear } = useCart()
  const toast = useToast()
  const [busy, setBusy] = useState(() => new Set())
  const [conflict, setConflict] = useState(null) // the dish the user tried to add
  const [replacing, setReplacing] = useState(false)

  const run = useCallback(async (foodId, action) => {
    setBusy((s) => new Set(s).add(foodId))
    try {
      await action()
    } finally {
      setBusy((s) => {
        const next = new Set(s)
        next.delete(foodId)
        return next
      })
    }
  }, [])

  const addFood = useCallback((food) => run(food.id, async () => {
    try {
      await add(food.id, 1)
    } catch (err) {
      if (err.response?.status === 409) setConflict(food)
      else toast.error(getErrorMessage(err))
    }
  }), [run, add, toast])

  const increase = useCallback((item) => run(item.foodId, async () => {
    try {
      await update(item.id, item.quantity + 1)
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }), [run, update, toast])

  const decrease = useCallback((item) => run(item.foodId, async () => {
    try {
      if (item.quantity > 1) await update(item.id, item.quantity - 1)
      else await remove(item.id)
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }), [run, update, remove, toast])

  const removeItem = useCallback((item) => run(item.foodId, async () => {
    try {
      await remove(item.id)
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }), [run, remove, toast])

  const confirmReplace = useCallback(async () => {
    if (!conflict) return
    setReplacing(true)
    try {
      await clear()
      await add(conflict.id, 1)
      toast.success(`Cart cleared. ${conflict.name} added.`)
      setConflict(null)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setReplacing(false)
    }
  }, [conflict, clear, add, toast])

  const cancelReplace = useCallback(() => setConflict(null), [])

  const itemFor = useCallback((foodId) => cart.items.find((i) => i.foodId === foodId), [cart.items])

  return {
    cart, itemFor, isBusy: (foodId) => busy.has(foodId),
    addFood, increase, decrease, removeItem, clear,
    conflict, replacing, confirmReplace, cancelReplace,
  }
}
