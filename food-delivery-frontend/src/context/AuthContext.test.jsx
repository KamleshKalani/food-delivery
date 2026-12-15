import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AUTH_STORAGE_KEY } from '../api/client'
import { AuthProvider, SESSION_EXPIRED_EVENT, tokenExpiry, useAuth } from './AuthContext'

vi.mock('../api/services', () => ({ authApi: {} }))

const jwt = (expSeconds) => `h.${btoa(JSON.stringify({ sub: 'a@b.c', exp: expSeconds }))}.s`
const ALI = { id: 2, fullName: 'Ali Khan', role: 'CUSTOMER' }
const HINA = { id: 3, fullName: 'Hina Customer', role: 'CUSTOMER' }

function WhoAmI() {
  const { user } = useAuth()
  return <p>{user ? user.fullName : 'guest'}</p>
}

function renderWith(saved) {
  localStorage.clear()
  if (saved) localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(saved))
  return render(<AuthProvider><WhoAmI /></AuthProvider>)
}

describe('AuthContext session handling', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] }))
  afterEach(() => vi.useRealTimers())

  it('reads the expiry of a JWT and ignores tokens it cannot read', () => {
    expect(tokenExpiry(jwt(1_800_000_000))).toBe(1_800_000_000_000)
    expect(tokenExpiry('test-token')).toBeNull()
  })

  it('drops a token that expired while the app was closed', () => {
    renderWith({ token: jwt(Math.floor(Date.now() / 1000) - 60), user: ALI })
    expect(screen.getByText('guest')).toBeInTheDocument()
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()
  })

  it('logs out and announces it when the token expires', () => {
    const onExpired = vi.fn()
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired)
    renderWith({ token: jwt(Math.floor(Date.now() / 1000) + 60), user: ALI })
    expect(screen.getByText('Ali Khan')).toBeInTheDocument()

    act(() => { vi.advanceTimersByTime(61_000) })
    expect(screen.getByText('guest')).toBeInTheDocument()
    expect(onExpired).toHaveBeenCalledTimes(1)
    window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired)
  })

  it('follows a login with another account in a different tab', () => {
    renderWith({ token: 'token-a', user: ALI })
    act(() => {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ token: 'token-b', user: HINA }))
      window.dispatchEvent(new StorageEvent('storage', { key: AUTH_STORAGE_KEY }))
    })
    expect(screen.getByText('Hina Customer')).toBeInTheDocument()
  })
})
