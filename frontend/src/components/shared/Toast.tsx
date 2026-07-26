import type { Toast as ToastType } from '../../hooks/useToast'

interface ToastContainerProps {
  toasts: ToastType[]
  onRemove: (id: string) => void
}

export function ToastContainer({ toasts, onRemove }: ToastContainerProps) {
  if (toasts.length === 0) return null

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
      {toasts.map(toast => (
        <div
          key={toast.id}
          className="px-4 py-3 rounded-2xl glass-card animate-rise"
          role="alert"
        >
          <div className="flex items-center justify-between gap-3">
            <span className={`text-sm ${toast.type === 'error' ? 'text-[var(--color-error)]' : toast.type === 'success' ? 'text-[var(--color-success)]' : 'text-[var(--color-text)]'}`}>
              {toast.message}
            </span>
            <button
              onClick={() => onRemove(toast.id)}
              className="text-[var(--color-text-faint)] hover:text-[var(--color-text)] cursor-pointer text-sm"
              aria-label="Cerrar"
            >
              ✕
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
