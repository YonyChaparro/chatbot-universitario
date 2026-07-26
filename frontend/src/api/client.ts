const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string }

interface RequestOptions {
  method: 'GET' | 'POST'
  path: string
  body?: unknown
  token?: string
  timeoutMs?: number
}

export async function apiCall<T>(options: RequestOptions): Promise<ApiResult<T>> {
  const { method, path, body, token, timeoutMs = 30_000 } = options
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    const res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })

    const data = await res.json()

    if (res.ok) {
      return { ok: true, data: data as T }
    }
    return { ok: false, status: res.status, error: data.error ?? 'Error desconocido' }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, status: 0, error: 'La solicitud tardó demasiado. Intenta de nuevo.' }
    }
    return { ok: false, status: 0, error: 'No se pudo conectar. Revisa tu conexión a internet.' }
  } finally {
    clearTimeout(timer)
  }
}
