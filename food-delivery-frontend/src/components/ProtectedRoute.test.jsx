import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AUTH_STORAGE_KEY } from '../api/client'
import { AuthProvider } from '../context/AuthContext'
import ProtectedRoute from './ProtectedRoute'

function LoginStub() {
  const location = useLocation()
  return <p>Login page, back to {location.state?.from}</p>
}

function renderAt(path, user) {
  if (user) localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ token: 'test-token', user }))
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<p>Home page</p>} />
          <Route path="/login" element={<LoginStub />} />
          <Route path="/owner" element={<p>Owner dashboard</p>} />
          <Route element={<ProtectedRoute roles={['CUSTOMER']} />}>
            <Route path="/cart" element={<p>Cart page</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

describe('ProtectedRoute', () => {
  it('sends guests to the login page', () => {
    renderAt('/cart', null)
    expect(screen.getByText(/Login page/)).toBeInTheDocument()
  })

  it('sends users with the wrong role to their own home', () => {
    renderAt('/cart', { id: 1, fullName: 'Sara', role: 'RESTAURANT_OWNER' })
    expect(screen.getByText('Owner dashboard')).toBeInTheDocument()
  })

  it('shows the page to users with the right role', () => {
    renderAt('/cart', { id: 2, fullName: 'Ali', role: 'CUSTOMER' })
    expect(screen.getByText('Cart page')).toBeInTheDocument()
  })

  it('remembers the full address, query and hash included, for after login', () => {
    renderAt('/cart?payment=success&session_id=cs_1#rate', null)
    expect(screen.getByText('Login page, back to /cart?payment=success&session_id=cs_1#rate')).toBeInTheDocument()
  })
})
