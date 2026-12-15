import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ThemeToggle from '../components/ThemeToggle'
import { THEME_KEY, ThemeProvider } from './ThemeContext'

function mockSystem(dark) {
  window.matchMedia = vi.fn().mockReturnValue({ matches: dark, addEventListener: vi.fn(), removeEventListener: vi.fn() })
}
const renderToggle = () => render(<ThemeProvider><ThemeToggle /></ThemeProvider>)

describe('Theme', () => {
  afterEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
    delete window.matchMedia
  })

  it('follows the device setting until the user chooses', () => {
    mockSystem(true)
    renderToggle()
    expect(document.documentElement).toHaveClass('dark')
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument()
  })

  it('switches and remembers the choice', async () => {
    mockSystem(false)
    const user = userEvent.setup()
    const { unmount } = renderToggle()
    expect(document.documentElement).not.toHaveClass('dark')

    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }))
    expect(document.documentElement).toHaveClass('dark')
    expect(localStorage.getItem(THEME_KEY)).toBe('dark')
    unmount()

    renderToggle() // a new visit keeps the saved theme even though the device is light
    expect(document.documentElement).toHaveClass('dark')
    await user.click(screen.getByRole('button', { name: 'Switch to light theme' }))
    expect(document.documentElement).not.toHaveClass('dark')
    expect(localStorage.getItem(THEME_KEY)).toBe('light')
  })
})
