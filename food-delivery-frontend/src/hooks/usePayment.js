import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { paymentApi } from '../api/services'
import { useToast } from '../context/ToastContext'
import { getErrorMessage } from '../utils/errors'

/** Starts Stripe Checkout for an order. `paying` holds the order id while the redirect is being prepared. */
export function usePayNow() {
  const toast = useToast()
  const [paying, setPaying] = useState(null)

  const payNow = async (orderId) => {
    setPaying(orderId)
    try {
      const { url } = await paymentApi.startCheckout(orderId)
      window.location.assign(url) // Stripe-hosted page; card details never touch our server
    } catch (err) {
      toast.error(getErrorMessage(err))
      setPaying(null)
    }
  }

  return { paying, payNow }
}

/**
 * Stripe sends the customer back with ?payment=success&session_id=… or ?payment=cancelled.
 * Confirms the session once, clears the query string, then calls onSettled so the page can reload.
 */
export function usePaymentReturn(onSettled) {
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const handled = useRef(false)
  const onSettledRef = useRef(onSettled)

  useEffect(() => {
    onSettledRef.current = onSettled
  })

  useEffect(() => {
    const result = searchParams.get('payment')
    if (!result || handled.current) return
    handled.current = true
    const sessionId = searchParams.get('session_id')
    setSearchParams({}, { replace: true })

    if (result === 'success' && sessionId) {
      paymentApi.confirm(sessionId)
        .then((order) => {
          if (order.paymentStatus === 'PAID') toast.success(`Payment received. Order #${order.id} sent to the restaurant.`)
          else toast.info('Payment is still processing. This page will update shortly.')
          onSettledRef.current?.(order)
        })
        .catch((err) => toast.error(getErrorMessage(err)))
    } else if (result === 'cancelled') {
      toast.info('Payment cancelled. You can pay again or cancel the order.')
    }
  }, [searchParams, setSearchParams, toast])
}
