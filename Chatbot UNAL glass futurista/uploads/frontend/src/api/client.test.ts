import { describe, it, expect, vi, afterEach } from 'vitest'
import { apiCall } from './client'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('apiCall', () => {
  it('returns ok: true with data on success', async () => {
    const mockData = { answer: 'test', sources: [] }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockData),
    }))

    const result = await apiCall({ method: 'POST', path: '/chat', body: { question: 'hi' } })
    expect(result).toEqual({ ok: true, data: mockData })
  })

  it('sends correct headers and body', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({}),
    })
    vi.stubGlobal('fetch', fetchMock)

    await apiCall({ method: 'POST', path: '/chat', body: { question: 'test' }, token: 'my-token' })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/chat'),
      expect.objectContaining({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer my-token',
        },
        body: JSON.stringify({ question: 'test' }),
      })
    )
  })

  it('returns error on 4xx response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: () => Promise.resolve({ error: 'No autorizado' }),
    }))

    const result = await apiCall({ method: 'GET', path: '/admin/status' })
    expect(result).toEqual({ ok: false, status: 401, error: 'No autorizado' })
  })

  it('returns error on 5xx response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.resolve({ error: 'Internal server error' }),
    }))

    const result = await apiCall({ method: 'POST', path: '/chat', body: { question: 'x' } })
    expect(result).toEqual({ ok: false, status: 500, error: 'Internal server error' })
  })

  it('returns timeout error on AbortError', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(
      Object.assign(new DOMException('Aborted', 'AbortError'))
    ))

    const result = await apiCall({ method: 'GET', path: '/test', timeoutMs: 1 })
    expect(result).toEqual({
      ok: false,
      status: 0,
      error: 'La solicitud tardó demasiado. Intenta de nuevo.',
    })
  })

  it('returns network error on fetch failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    const result = await apiCall({ method: 'GET', path: '/test' })
    expect(result).toEqual({
      ok: false,
      status: 0,
      error: 'No se pudo conectar. Revisa tu conexión a internet.',
    })
  })

  it('does not include Authorization header when no token', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
    vi.stubGlobal('fetch', fetchMock)

    await apiCall({ method: 'GET', path: '/chat' })

    const headers = fetchMock.mock.calls[0][1].headers
    expect(headers).not.toHaveProperty('Authorization')
  })
})
