import { describe, it, expect, vi, afterEach } from 'vitest'
import { login, getStatus, triggerSync, updateSecret } from './adminApi'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('adminApi', () => {
  describe('login', () => {
    it('sends POST /admin/login with password', async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ token: 'jwt-token-123' }),
      })
      vi.stubGlobal('fetch', fetchMock)

      const result = await login('my-password')

      expect(result).toEqual({ ok: true, data: { token: 'jwt-token-123' } })
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/admin/login'),
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ password: 'my-password' }),
        })
      )
    })

    it('returns error on 401', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: () => Promise.resolve({ error: 'Contraseña incorrecta' }),
      }))

      const result = await login('wrong')
      expect(result).toEqual({ ok: false, status: 401, error: 'Contraseña incorrecta' })
    })
  })

  describe('getStatus', () => {
    it('sends GET /admin/status with Bearer token', async () => {
      const mockStatus = {
        auxiliares_last_sync: '2026-07-24T17:00:27Z',
        auxiliares_total: 113,
        auxiliares_last_id: '2026-C1382',
        monitores_last_sync: '2026-07-24T17:00:27Z',
        monitores_total: 10898,
        web_last_sync: '2026-07-24T00:23:52Z',
        web_total: 9,
      }
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockStatus),
      })
      vi.stubGlobal('fetch', fetchMock)

      const result = await getStatus('my-token')

      expect(result).toEqual({ ok: true, data: mockStatus })
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/admin/status'),
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            'Authorization': 'Bearer my-token',
          }),
        })
      )
    })
  })

  describe('triggerSync', () => {
    it('sends POST /admin/sync with source', async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ status: 'started', source: 'monitores' }),
      })
      vi.stubGlobal('fetch', fetchMock)

      const result = await triggerSync('monitores', 'token-123')

      expect(result).toEqual({ ok: true, data: { status: 'started', source: 'monitores' } })
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/admin/sync'),
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ source: 'monitores' }),
          headers: expect.objectContaining({ 'Authorization': 'Bearer token-123' }),
        })
      )
    })
  })

  describe('updateSecret', () => {
    it('sends POST /admin/secrets with name and value', async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ ok: true }),
      })
      vi.stubGlobal('fetch', fetchMock)

      const result = await updateSecret({ name: 'api-key', value: 'new-val' }, 'tok')

      expect(result).toEqual({ ok: true, data: { ok: true } })
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/admin/secrets'),
        expect.objectContaining({
          body: JSON.stringify({ name: 'api-key', value: 'new-val' }),
        })
      )
    })
  })
})
