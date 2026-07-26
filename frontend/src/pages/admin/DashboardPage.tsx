import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../../context/AuthContext'
import { getStatus } from '../../api/adminApi'
import type { SystemStatus } from '../../types/admin'
import { formatDate } from '../../utils'

export function DashboardPage() {
  const { token, logout } = useAuth()
  const [status, setStatus] = useState<SystemStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchStatus = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError(null)
    const result = await getStatus(token)
    if (result.ok) {
      setStatus(result.data)
    } else {
      if (result.status === 401) logout()
      else setError(result.error)
    }
    setLoading(false)
  }, [token, logout])

  useEffect(() => { fetchStatus() }, [fetchStatus])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="w-8 h-8 rounded-full border-2 border-[var(--color-accent-3)] border-t-transparent animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 rounded-[22px] glass-card text-center">
        <p className="text-sm text-[var(--color-error)] mb-4">{error}</p>
        <button onClick={fetchStatus} className="btn-gradient px-5 py-2.5 text-sm">Reintentar</button>
      </div>
    )
  }

  if (!status) return null

  const cards = [
    { icon: '📋', label: 'Auxiliares', lastSync: status.auxiliares_last_sync, total: status.auxiliares_total, extra: status.auxiliares_last_id ? `Último ID: ${status.auxiliares_last_id}` : undefined },
    { icon: '👥', label: 'Monitores', lastSync: status.monitores_last_sync, total: status.monitores_total },
    { icon: '🌐', label: 'Web', lastSync: status.web_last_sync, total: status.web_total, extra: 'chunks' },
  ]

  return (
    <div>
      <div className="flex items-center justify-between gap-4 mb-6">
        <h2 className="text-[26px] font-bold text-[var(--color-text)] tracking-[-0.4px]" style={{ fontFamily: 'var(--font-display)' }}>Estado del Sistema</h2>
        <button onClick={fetchStatus} className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass text-sm text-[var(--color-text-muted)] font-medium cursor-pointer transition-all hover:text-white hover:-translate-y-0.5">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 12a9 9 0 1 1-2.6-6.4" /><path d="M21 3v6h-6" /></svg>
          Refrescar
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map(c => (
          <div key={c.label} className="p-[22px] rounded-[22px] glass-card transition-transform hover:-translate-y-1">
            <div className="flex items-center gap-3 mb-4">
              <span className="w-10 h-10 rounded-xl flex items-center justify-center text-lg" style={{ background: 'var(--color-field)', border: '1px solid var(--color-glass-border)' }}>
                {c.icon}
              </span>
              <h3 className="text-[17px] font-semibold text-[var(--color-text)]" style={{ fontFamily: 'var(--font-display)' }}>{c.label}</h3>
            </div>
            <div className="flex justify-between py-1.5 text-sm">
              <span className="text-[var(--color-text-faint)]">Último sync</span>
              <span className="text-[var(--color-text)]">{formatDate(c.lastSync)}</span>
            </div>
            <div className="flex justify-between py-1.5 text-sm">
              <span className="text-[var(--color-text-faint)]">Total</span>
              <span className="text-[var(--color-text)] font-bold">{c.total.toLocaleString('es-CO')}</span>
            </div>
            {c.extra && (
              <div className="mt-2 text-xs text-[var(--color-text-faint)]">{c.extra}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
