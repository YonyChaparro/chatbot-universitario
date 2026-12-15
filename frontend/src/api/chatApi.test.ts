import { describe, it, expect, vi, afterEach } from 'vitest'
import { askQuestion } from './chatApi'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('askQuestion', () => {
  it('sends POST /chat with question body', async () => {
    const mockResponse = { answer: 'Respuesta test', sources: ['doc-1'] }
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockResponse),
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await askQuestion('¿Hay convocatorias?')

    expect(result).toEqual({ ok: true, data: mockResponse })
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/chat'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ question: '¿Hay convocatorias?' }),
      })
    )
  })

  it('returns error on failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: () => Promise.resolve({ error: "El campo 'question' es requerido" }),
    }))

    const result = await askQuestion('')
    expect(result).toEqual({ ok: false, status: 400, error: "El campo 'question' es requerido" })
  })
})

describe('askQuestion with history', () => {
  it('adds history to the body when there are previous turns', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ answer: 'ok', sources: [] }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const history = [
      { role: 'user' as const, content: 'Hola' },
      { role: 'assistant' as const, content: 'Hola, ¿en qué te ayudo?' },
    ]
    await askQuestion('¿Y para monitores?', history)

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/chat'),
      expect.objectContaining({
        body: JSON.stringify({ question: '¿Y para monitores?', history }),
      })
    )
  })
})
