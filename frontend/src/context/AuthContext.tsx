import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import { login as apiLogin } from '../api/adminApi'
import { isTokenExpired } from '../utils'

interface AuthContextValue {
  token: string | null
  isAuthenticated: boolean
  login: (password: string) => Promise<{ ok: boolean; error?: string }>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null)

  const isAuthenticated = token !== null && !isTokenExpired(token)

  const logout = useCallback(() => setToken(null), [])

  const login = useCallback(async (password: string) => {
    const result = await apiLogin(password)
    if (result.ok) {
      setToken(result.data.token)
      return { ok: true }
    }
    return { ok: false, error: result.error }
  }, [])

  // Auto-expire check every 60s
  useEffect(() => {
    if (!token) return
    const interval = setInterval(() => {
      if (isTokenExpired(token)) {
        setToken(null)
      }
    }, 60_000)
    return () => clearInterval(interval)
  }, [token])

  return (
    <AuthContext.Provider value={{ token, isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
