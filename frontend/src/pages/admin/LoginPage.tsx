import { useState, type FormEvent } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import Aurora from '../../components/ui/Aurora'
import MeshGradient from '../../components/ui/MeshGradient'

export function LoginPage() {
  const { login } = useAuth()
  const { isDark } = useTheme()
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
    <div className="fixed inset-0 flex items-center justify-center px-5" style={{ background: 'var(--color-bg)', transition: 'background 0.4s ease' }}>
      {/* Background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        {isDark ? (
          <Aurora colorStops={['#2f6bff', '#7c3aed', '#22d3ee']} blend={0.5} amplitude={1.2} speed={0.4} />
        ) : (
          <MeshGradient colors={['#a5b4fc', '#c4b5fd', '#67e8f9', '#fda4af']} speed={0.7} />
        )}
      </div>

      <div className="relative z-10 w-full max-w-[400px] animate-rise">
        {/* Icon + title */}
        <div className="text-center mb-7">
          <div
            className="w-[66px] h-[66px] mx-auto mb-5 rounded-[20px] flex items-center justify-center animate-floaty"
            style={{
              background: 'var(--color-glass)',
              border: '1px solid var(--color-glass-border)',
              backdropFilter: 'blur(18px)',
              WebkitBackdropFilter: 'blur(18px)',
              boxShadow: 'inset 0 1px 0 var(--color-glass-highlight)',
            }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent-3)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="11" width="16" height="10" rx="2.5" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              <circle cx="12" cy="16" r="1.4" fill="var(--color-accent-3)" stroke="none" />
            </svg>
          </div>
          <h1 className="text-[32px] font-bold text-[var(--color-text)] tracking-[-0.5px]" style={{ fontFamily: 'var(--font-display)' }}>Panel Admin</h1>
          <p className="text-base text-[var(--color-text-muted)] mt-2">Chatbot RAG — UNAL</p>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="p-[26px] rounded-[24px]"
          style={{
            background: 'var(--color-glass-strong)',
            border: '1px solid var(--color-glass-border)',
            backdropFilter: 'blur(24px) saturate(150%)',
            WebkitBackdropFilter: 'blur(24px) saturate(150%)',
            boxShadow: 'inset 0 1px 0 var(--color-glass-highlight), 0 24px 60px rgba(0,0,0,0.4)',
          }}
        >
          <label className="block text-sm font-semibold text-[var(--color-text)] mb-2">Contraseña</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            autoComplete="off"
            placeholder="Ingresa la contraseña"
            className="field-glass"
          />

          {error && <p className="mt-3 text-sm text-[var(--color-error)]">{error}</p>}

          <button type="submit" disabled={loading} className="btn-gradient w-full mt-[18px] py-3.5 text-base">
            {loading ? 'Verificando...' : 'Iniciar sesión'}
          </button>
        </form>
      </div>
    </div>
  )
}
