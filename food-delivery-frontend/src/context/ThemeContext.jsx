import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react'

// Must match the inline script in index.html, which applies the theme before React loads (no white flash).
export const THEME_KEY = 'theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'

function readChoice() {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    return saved === 'light' || saved === 'dark' ? saved : null
  } catch {
    return null
  }
}

function subscribe(onChange) {
  const media = window.matchMedia?.(DARK_QUERY)
  media?.addEventListener?.('change', onChange)
  return () => media?.removeEventListener?.('change', onChange)
}
const systemPrefersDark = () => window.matchMedia?.(DARK_QUERY).matches ?? false

const ThemeContext = createContext({ theme: 'light', toggleTheme: () => {} })

/** Follows the device setting until the user picks a theme; the pick is remembered on this browser. */
export function ThemeProvider({ children }) {
  const [choice, setChoice] = useState(readChoice)
  const systemDark = useSyncExternalStore(subscribe, systemPrefersDark, () => false)
  const theme = choice ?? (systemDark ? 'dark' : 'light')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  const toggleTheme = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark'
    try { localStorage.setItem(THEME_KEY, next) } catch { /* private mode: still switch for this visit */ }
    setChoice(next)
  }, [theme])

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => useContext(ThemeContext)
