import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ErrorMessage from '../components/ErrorMessage'
import PasswordInput from '../components/PasswordInput'
import { homePathFor, useAuth } from '../context/AuthContext'
import { getErrorMessage, getFieldErrors } from '../utils/errors'

const ROLES = [
  { value: 'CUSTOMER', title: 'I want to order food', icon: '🍔' },
  { value: 'RESTAURANT_OWNER', title: 'I own a restaurant', icon: '🏪' },
]

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ fullName: '', email: '', password: '', phone: '', role: 'CUSTOMER' })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setErrors({})
    try {
      const user = await register({ ...form, phone: form.phone.trim() || null })
      navigate(homePathFor(user.role), { replace: true })
    } catch (err) {
      setErrors(getFieldErrors(err))
      setError(getErrorMessage(err, 'Registration failed'))
    } finally {
      setLoading(false)
    }
  }

  const fieldError = (key) => errors[key] && <p className="field-error">{errors[key]}</p>

  return (
    <div className="container-page flex justify-center py-14">
      <div className="card w-full max-w-md p-8">
        <h1 className="text-2xl font-extrabold text-stone-900">Create your account</h1>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <ErrorMessage message={error} />

          <fieldset>
            <legend className="label">Account type</legend>
            <div className="grid grid-cols-2 gap-3">
              {ROLES.map((r) => (
                <label key={r.value}
                  className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 p-3 text-center text-sm font-medium ${form.role === r.value ? 'border-orange-500 bg-orange-50 text-orange-800' : 'border-stone-200 text-stone-600 hover:border-stone-300'}`}>
                  <input type="radio" name="role" value={r.value} checked={form.role === r.value}
                    onChange={set('role')} className="sr-only" />
                  <span className="text-2xl">{r.icon}</span>
                  {r.title}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label className="label" htmlFor="fullName">Full name</label>
            <input id="fullName" className="input" autoComplete="name" value={form.fullName} onChange={set('fullName')} />
            {fieldError('fullName')}
          </div>
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" type="email" className="input" autoComplete="email" value={form.email} onChange={set('email')} />
            {fieldError('email')}
          </div>
          <div>
            <label className="label" htmlFor="phone">Phone (optional)</label>
            <input id="phone" className="input" autoComplete="tel" placeholder="03001234567" value={form.phone} onChange={set('phone')} />
            {fieldError('phone')}
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <PasswordInput id="password" autoComplete="new-password" value={form.password} onChange={set('password')} />
            {fieldError('password') || <p className="mt-1 text-xs text-stone-400">At least 8 characters.</p>}
          </div>
          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? 'Creating account…' : 'Sign up'}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-stone-500">
          Already have an account? <Link to="/login" className="font-semibold text-orange-700 hover:underline">Log in</Link>
        </p>
      </div>
    </div>
  )
}
