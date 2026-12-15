import { describe, expect, it } from 'vitest'
import { getErrorMessage, getFieldErrors } from './errors'

describe('API error helpers', () => {
  it('uses the backend message', () => {
    const error = { response: { data: { message: 'Email is already registered' } } }
    expect(getErrorMessage(error)).toBe('Email is already registered')
  })

  it('explains when the server cannot be reached', () => {
    expect(getErrorMessage(new Error('Network Error'))).toMatch(/Cannot reach the server/)
  })

  it('explains when the proxy cannot reach the backend', () => {
    expect(getErrorMessage({ response: { status: 502, data: '' } }, 'Registration failed')).toMatch(/Cannot reach the server/)
  })

  it('falls back when the response has no message', () => {
    expect(getErrorMessage({ response: { data: {} } }, 'Login failed')).toBe('Login failed')
  })

  it('returns field errors or an empty object', () => {
    const error = { response: { data: { fieldErrors: { email: 'must be a well-formed email address' } } } }
    expect(getFieldErrors(error)).toEqual({ email: 'must be a well-formed email address' })
    expect(getFieldErrors({})).toEqual({})
  })
})
