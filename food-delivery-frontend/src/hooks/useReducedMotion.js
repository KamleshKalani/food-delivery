import { useSyncExternalStore } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

function subscribe(onChange) {
  const media = window.matchMedia?.(QUERY)
  media?.addEventListener?.('change', onChange)
  return () => media?.removeEventListener?.('change', onChange)
}

const getSnapshot = () => window.matchMedia?.(QUERY).matches ?? false

/** True when the user asked the OS for less motion. Updates live if they change the setting. */
export default function useReducedMotion() {
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}
