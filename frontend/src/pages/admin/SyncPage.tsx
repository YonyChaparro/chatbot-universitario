import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { triggerSync } from '../../api/adminApi'
import type { SyncSource } from '../../types/admin'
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

      <h2 className="text-[26px] font-bold text-[var(--color-text)] mb-2 tracking-[-0.4px]" style={{ fontFamily: 'var(--font-display)' }}>Sincronización Manual</h2>
      <p className="text-base text-[var(--color-text-muted)] mb-6 max-w-[640px] leading-relaxed">
        Dispara una re-ingesta de la fuente seleccionada. El proceso corre en segundo plano (~2 minutos).
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {SOURCES.map(s => (
          <div key={s.key} className="p-[26px] rounded-[22px] glass-card text-center transition-transform hover:-translate-y-1">
            <span className="w-[52px] h-[52px] mx-auto mb-4 rounded-2xl flex items-center justify-center text-xl" style={{ background: 'var(--color-field)', border: '1px solid var(--color-glass-border)' }}>
              {s.icon}
            </span>
            <h3 className="text-[17px] font-semibold text-[var(--color-text)] mb-4" style={{ fontFamily: 'var(--font-display)' }}>{s.label}</h3>
            <button
              onClick={() => handleSync(s.key)}
              disabled={loadingSource !== null}
              className="btn-gradient w-full py-3 text-[15px]"
            >
              {loadingSource === s.key ? 'Iniciando...' : 'Sincronizar'}
            </button>
          </div>
        ))}
      </div>

      <div className="mt-5 p-4 rounded-2xl flex gap-3 items-start" style={{ background: 'var(--color-field)', border: '1px solid var(--color-glass-border)' }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f5b23d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 mt-0.5">
          <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12" y2="17" />
        </svg>
        <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
          La sincronización puede fallar con un error si el backend no ha sido actualizado con los nombres de función correctos.
        </p>
      </div>
    </div>
  )
}
