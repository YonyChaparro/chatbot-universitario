import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { triggerSync } from '../../api/adminApi'
import type { SyncSource } from '../../types/admin'
import { Button } from '../../components/shared/Button'
import { useToast } from '../../hooks/useToast'
import { ToastContainer } from '../../components/shared/Toast'

const SOURCES: { key: SyncSource; icon: string; label: string }[] = [
  { key: 'auxiliares', icon: '📋', label: 'Auxiliares' },
  { key: 'monitores', icon: '👥', label: 'Monitores' },
  { key: 'web', icon: '🌐', label: 'Web' },
]

export function SyncPage() {
  const { token, logout } = useAuth()
  const [loadingSource, setLoadingSource] = useState<SyncSource | null>(null)
  const { toasts, addToast, removeToast } = useToast()

  const handleSync = async (source: SyncSource) => {
    if (!token) return
    setLoadingSource(source)
    const result = await triggerSync(source, token)
    setLoadingSource(null)

    if (result.ok) {
      addToast(`Sincronización iniciada para ${source}`, 'success')
    } else {
      if (result.status === 401) logout()
      else addToast(result.error, 'error')
    }
  }

  return (
    <div>
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <h2 className="text-tagline text-ink mb-2">Sincronización Manual</h2>
      <p className="text-body text-ink-muted-80 mb-6">
        Dispara una re-ingesta de la fuente seleccionada. El proceso corre en segundo plano (~2 minutos).
      </p>

      <div className="grid gap-4 sm:grid-cols-3">
        {SOURCES.map(s => (
          <div key={s.key} className="bg-canvas rounded-lg border border-hairline p-6 text-center">
            <span className="text-display-lg block mb-3">{s.icon}</span>
            <h3 className="text-body-strong text-ink mb-4">{s.label}</h3>
            <Button
              onClick={() => handleSync(s.key)}
              loading={loadingSource === s.key}
              disabled={loadingSource !== null}
              className="w-full"
            >
              Sincronizar
            </Button>
          </div>
        ))}
      </div>

      <div className="mt-6 p-4 bg-canvas-parchment rounded-lg border border-divider-soft">
        <p className="text-caption text-ink-muted-48">
          ⚠️ La sincronización puede fallar con un error si el backend no ha sido actualizado con los nombres de función correctos.
        </p>
      </div>
    </div>
  )
}
