import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import ErrorMessage from '../components/ErrorMessage'
import PasswordInput from '../components/PasswordInput'
import { homePathFor, useAuth } from '../context/AuthContext'
import { getErrorMessage } from '../utils/errors'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const user = await login(form.email, form.password)
      // Customers go back to the page they came from (e.g. a menu); other roles go to their dashboard.
      const from = location.state?.from
      navigate(user.role === 'CUSTOMER' && from ? from : homePathFor(user.role), { replace: true })
    } catch (err) {
      setError(getErrorMessage(err, 'Login failed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container-page flex justify-center py-14">
      <div className="card w-full max-w-md p-8">
        <h1 className="text-2xl font-extrabold text-stone-900">Welcome back</h1>
        <p className="mt-1 text-sm text-stone-500">Log in to order food or manage your restaurant.</p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <ErrorMessage message={error} />
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="email" className="input" required
              value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <PasswordInput id="password" autoComplete="current-password" required
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? 'Logging in…' : 'Log in'}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-stone-500">
          New here? <Link to="/register" className="font-semibold text-orange-700 hover:underline">Create an account</Link>
        </p>
      </div>
    </div>
  )
}
