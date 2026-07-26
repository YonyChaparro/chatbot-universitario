import { describe, it, expect, vi, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { AuthProvider, useAuth } from './AuthContext'
import type { ReactNode } from 'react'

vi.mock('../api/adminApi', () => ({
  login: vi.fn(),
}))

import { login as mockLoginApi } from '../api/adminApi'
const mockLogin = vi.mocked(mockLoginApi)

afterEach(() => {
  vi.restoreAllMocks()
})

function wrapper({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>
}

describe('AuthContext / useAuth', () => {
  it('starts unauthenticated', () => {
    const { result } = renderHook(() => useAuth(), { wrapper })
    expect(result.current.isAuthenticated).toBe(false)
    expect(result.current.token).toBeNull()
  })

  it('login sets token on success', async () => {
    // Create a token that expires in the future
    const futureExp = Math.floor(Date.now() / 1000) + 3600
    const payload = btoa(JSON.stringify({ sub: 'admin', exp: futureExp }))
    const token = `header.${payload}.signature`

    mockLogin.mockResolvedValue({ ok: true, data: { token } })

    const { result } = renderHook(() => useAuth(), { wrapper })

    let loginResult: { ok: boolean; error?: string }
    await act(async () => {
      loginResult = await result.current.login('correct-pass')
    })

    expect(loginResult!.ok).toBe(true)
    expect(result.current.isAuthenticated).toBe(true)
    expect(result.current.token).toBe(token)
  })

  it('login returns error on failure', async () => {
    mockLogin.mockResolvedValue({ ok: false, status: 401, error: 'Contraseña incorrecta' })

    const { result } = renderHook(() => useAuth(), { wrapper })

    let loginResult: { ok: boolean; error?: string }
    await act(async () => {
      loginResult = await result.current.login('wrong')
    })

    expect(loginResult!.ok).toBe(false)
    expect(loginResult!.error).toBe('Contraseña incorrecta')
    expect(result.current.isAuthenticated).toBe(false)
  })

  it('logout clears token', async () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600
    const payload = btoa(JSON.stringify({ sub: 'admin', exp: futureExp }))
    const token = `header.${payload}.signature`
    mockLogin.mockResolvedValue({ ok: true, data: { token } })

    const { result } = renderHook(() => useAuth(), { wrapper })

    await act(async () => {
      await result.current.login('pass')
    })
    expect(result.current.isAuthenticated).toBe(true)

    act(() => {
      result.current.logout()
    })
    expect(result.current.isAuthenticated).toBe(false)
    expect(result.current.token).toBeNull()
  })

  it('isAuthenticated is false when token is expired', async () => {
    // Token that already expired
    const pastExp = Math.floor(Date.now() / 1000) - 3600
    const payload = btoa(JSON.stringify({ sub: 'admin', exp: pastExp }))
    const token = `header.${payload}.signature`
    mockLogin.mockResolvedValue({ ok: true, data: { token } })

    const { result } = renderHook(() => useAuth(), { wrapper })

    await act(async () => {
      await result.current.login('pass')
    })

    // Token is stored but isAuthenticated should be false (expired)
    expect(result.current.token).toBe(token)
    expect(result.current.isAuthenticated).toBe(false)
  })
})
