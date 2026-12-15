import { Client } from '@stomp/stompjs'
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'

const LiveContext = createContext(null)

function wsUrl() {
  if (import.meta.env.VITE_WS_URL) return import.meta.env.VITE_WS_URL
  const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
  return `${protocol}://${window.location.host}/ws`
}

/**
 * Keeps one STOMP connection open for logged-in customers and restaurant owners.
 * Order notifications arrive on /user/queue/orders; pages listen with useLiveOrders().
 */
export function LiveProvider({ children }) {
  const { user, token } = useAuth()
  const toast = useToast()
  const [connected, setConnected] = useState(false)
  const listeners = useRef(new Set())

  const wantsLive = Boolean(token) && (user?.role === 'CUSTOMER' || user?.role === 'RESTAURANT_OWNER')

  useEffect(() => {
    if (!wantsLive) return undefined

    let everConnected = false
    const client = new Client({
      brokerURL: wsUrl(),
      connectHeaders: { Authorization: `Bearer ${token}` },
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => {
        setConnected(true)
        // After a reconnect, pages reload their data in case they missed messages while offline.
        if (everConnected) listeners.current.forEach((fn) => fn({ type: 'RECONNECTED' }))
        everConnected = true
        client.subscribe('/user/queue/orders', (frame) => {
          const event = JSON.parse(frame.body)
          if (event.message) {
            if (event.type === 'NEW_ORDER') toast.success(`🔔 ${event.message}`)
            else toast.info(event.message)
          }
          listeners.current.forEach((fn) => fn(event))
        })
      },
      onWebSocketClose: () => setConnected(false),
      onStompError: () => setConnected(false),
    })
    client.activate()

    return () => {
      client.deactivate()
      setConnected(false)
    }
  }, [wantsLive, token, toast])

  const value = useMemo(() => ({
    connected: wantsLive && connected,
    subscribe: (fn) => {
      listeners.current.add(fn)
      return () => listeners.current.delete(fn)
    },
  }), [wantsLive, connected])

  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLive() {
  const ctx = useContext(LiveContext)
  if (!ctx) throw new Error('useLive must be used inside LiveProvider')
  return ctx
}

/** Calls handler for every live order event. The latest handler is always used, so no deps are needed. */
// eslint-disable-next-line react-refresh/only-export-components
export function useLiveOrders(handler) {
  const { subscribe } = useLive()
  const handlerRef = useRef(handler)
  useEffect(() => {
    handlerRef.current = handler
  })
  useEffect(() => subscribe((event) => handlerRef.current(event)), [subscribe])
}
