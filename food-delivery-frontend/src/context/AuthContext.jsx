import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { AUTH_STORAGE_KEY } from '../api/client'
import { authApi } from '../api/services'

const AuthContext = createContext(null)

export const SESSION_EXPIRED_EVENT = 'fooddash:session-expired'

/** Expiry time of a JWT in ms, or null when the token cannot be read. */
// eslint-disable-next-line react-refresh/only-export-components
export function tokenExpiry(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null
  } catch {
    return null
  }
}

function readSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY)) || null
    const expiry = saved?.token ? tokenExpiry(saved.token) : null
    if (expiry !== null && expiry <= Date.now()) {
      localStorage.removeItem(AUTH_STORAGE_KEY) // expired while the app was closed
      return null
    }
    return saved
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readSaved) // { token, user } or null

  const save = useCallback((value) => {
    if (value) localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(value))
    else localStorage.removeItem(AUTH_STORAGE_KEY)
    setAuth(value)
  }, [])

  const logout = useCallback(() => save(null), [save])

  const login = useCallback(async (email, password) => {
    const res = await authApi.login({ email, password })
    save({ token: res.token, user: res.user })
    return res.user
  }, [save])

  const register = useCallback(async (form) => {
    const res = await authApi.register(form)
    save({ token: res.token, user: res.user })
    return res.user
  }, [save])

  useEffect(() => {
    window.addEventListener('fooddash:unauthorized', logout)
    return () => window.removeEventListener('fooddash:unauthorized', logout)
  }, [logout])

  // Log out the moment the token expires, so live updates do not silently stop.
  const token = auth?.token
  useEffect(() => {
    const expiry = token ? tokenExpiry(token) : null
    if (expiry === null) return undefined
    const timer = setTimeout(() => {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
      logout()
    }, Math.max(0, expiry - Date.now()))
    return () => clearTimeout(timer)
  }, [token, logout])

  // Another tab logged in, switched account or logged out: follow it, so this tab never acts with someone else's token.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === AUTH_STORAGE_KEY || e.key === null) setAuth(readSaved())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const value = useMemo(() => ({
    user: auth?.user ?? null,
    token: auth?.token ?? null,
    isLoggedIn: Boolean(auth?.token),
    login,
    register,
    logout,
  }), [auth, login, register, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

/** Where each role lands after login. */
// eslint-disable-next-line react-refresh/only-export-components
export function homePathFor(role) {
  if (role === 'RESTAURANT_OWNER') return '/owner'
  if (role === 'ADMIN') return '/admin'
  return '/'
}
