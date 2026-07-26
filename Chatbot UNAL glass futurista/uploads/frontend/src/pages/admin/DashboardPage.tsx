import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../../context/AuthContext'
import { getStatus } from '../../api/adminApi'
import type { SystemStatus } from '../../types/admin'
import { formatDate } from '../../utils'
import { Button } from '../../components/shared/Button'
import { LoadingSpinner } from '../../components/shared/LoadingSpinner'
import { ErrorMessage } from '../../components/shared/ErrorMessage'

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
      <div className="flex items-center justify-center py-12">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (error) {
    return <ErrorMessage message={error} onRetry={fetchStatus} />
  }

  if (!status) return null

  const sources = [
    {
      icon: '📋',
      label: 'Auxiliares',
      lastSync: status.auxiliares_last_sync,
      total: status.auxiliares_total,
      extra: status.auxiliares_last_id ? `Último ID: ${status.auxiliares_last_id}` : undefined,
    },
    {
      icon: '👥',
      label: 'Monitores',
      lastSync: status.monitores_last_sync,
      total: status.monitores_total,
    },
    {
      icon: '🌐',
      label: 'Web',
      lastSync: status.web_last_sync,
      total: status.web_total,
      extra: 'chunks',
    },
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-tagline text-ink">Estado del Sistema</h2>
        <Button variant="ghost" onClick={fetchStatus} className="text-caption">
          ⟳ Refrescar
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sources.map(s => (
          <div key={s.label} className="bg-canvas rounded-lg border border-hairline p-6">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lead">{s.icon}</span>
              <h3 className="text-body-strong text-ink">{s.label}</h3>
            </div>
            <dl className="space-y-2 text-caption">
              <div className="flex justify-between">
                <dt className="text-ink-muted-48">Último sync</dt>
                <dd className="text-ink">{formatDate(s.lastSync)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted-48">Total</dt>
                <dd className="text-ink font-semibold">{s.total.toLocaleString('es-CO')}</dd>
              </div>
              {s.extra && (
                <div className="pt-1">
                  <span className="text-fine-print text-ink-muted-48">{s.extra}</span>
                </div>
              )}
            </dl>
          </div>
        ))}
      </div>
    </div>
  )
}
