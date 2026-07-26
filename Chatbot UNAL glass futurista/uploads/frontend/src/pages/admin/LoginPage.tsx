import { useState, type FormEvent } from 'react'
import { useAuth } from '../../context/AuthContext'
import { Button } from '../../components/shared/Button'

export function LoginPage() {
  const { login } = useAuth()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!password.trim()) return
    setLoading(true)
    setError('')
    const result = await login(password)
    setLoading(false)
    if (!result.ok) {
      setError(result.error ?? 'Contraseña incorrecta')
    }
  }

  return (
    <div className="min-h-dvh flex items-center justify-center bg-canvas-parchment px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-full bg-surface-tile-1 flex items-center justify-center mx-auto mb-4">
            <span className="text-on-dark text-body-strong">🔒</span>
          </div>
          <h1 className="text-display-lg text-ink">Panel Admin</h1>
          <p className="text-body text-ink-muted-80 mt-2">Chatbot RAG — UNAL</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-canvas rounded-lg border border-hairline p-6">
          <label htmlFor="password" className="block text-caption-strong text-ink mb-2">
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            autoComplete="off"
            placeholder="Ingresa la contraseña"
            className="w-full rounded-pill bg-canvas-parchment px-5 py-3 text-body placeholder:text-ink-muted-48 focus:outline-none focus:ring-2 focus:ring-primary-focus border border-hairline"
          />

          {error && (
            <p className="mt-3 text-caption text-error">{error}</p>
          )}

          <Button type="submit" loading={loading} className="w-full mt-4">
            Iniciar sesión
          </Button>
        </form>
      </div>
    </div>
  )
}
