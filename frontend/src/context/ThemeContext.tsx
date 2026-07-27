import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react'

type Theme = 'dark' | 'light'

interface ThemeContextValue {
  theme: Theme
  isDark: boolean
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

const DARK_VARS: Record<string, string> = {
  '--color-bg': '#06070d',
  '--color-text': '#eef1fb',
  '--color-text-muted': 'rgba(238,241,251,0.62)',
  '--color-text-faint': 'rgba(238,241,251,0.40)',
  '--color-glass': 'rgba(255,255,255,0.06)',
  '--color-glass-strong': 'rgba(255,255,255,0.10)',
  '--color-glass-border': 'rgba(255,255,255,0.14)',
  '--color-glass-highlight': 'rgba(255,255,255,0.22)',
  '--color-field': 'rgba(255,255,255,0.05)',
  '--color-accent-1': '#2563ff',
  '--color-accent-2': '#7c3aed',
  '--color-accent-3': '#22d3ee',
  '--aurora-opacity': '0.62',
}

const LIGHT_VARS: Record<string, string> = {
  '--color-bg': '#e7eefb',
  '--color-text': '#0c1230',
  '--color-text-muted': 'rgba(12,18,48,0.66)',
  '--color-text-faint': 'rgba(12,18,48,0.45)',
  '--color-glass': 'rgba(255,255,255,0.55)',
  '--color-glass-strong': 'rgba(255,255,255,0.72)',
  '--color-glass-border': 'rgba(255,255,255,0.85)',
  '--color-glass-highlight': 'rgba(255,255,255,0.95)',
  '--color-field': 'rgba(255,255,255,0.6)',
  '--color-accent-1': '#4f8cff',
  '--color-accent-2': '#9b6bff',
  '--color-accent-3': '#38dbef',
  '--aurora-opacity': '0.55',
}

function applyTheme(theme: Theme) {
  const vars = theme === 'dark' ? DARK_VARS : LIGHT_VARS
  const root = document.documentElement
  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value)
  }
  root.setAttribute('data-theme', theme)
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>('dark')
  const isDark = theme === 'dark'

  const toggleTheme = useCallback(() => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'))
  }, [])

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  return (
    <ThemeContext.Provider value={{ theme, isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
