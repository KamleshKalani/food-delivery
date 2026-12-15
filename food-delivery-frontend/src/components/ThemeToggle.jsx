import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

/** One button: shows the theme you would switch to, and says so for screen readers. */
export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const dark = theme === 'dark'
  const label = dark ? 'Switch to light theme' : 'Switch to dark theme'
  return (
    <button type="button" className="btn-icon" onClick={toggleTheme} aria-label={label} title={label}>
      {dark ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
    </button>
  )
}
