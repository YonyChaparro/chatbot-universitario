import type { Toast as ToastType } from '../../hooks/useToast'
import { cn } from '../../utils'

interface ToastContainerProps {
  toasts: ToastType[]
  onRemove: (id: string) => void
}

const typeClasses = {
  success: 'bg-success/10 text-success border-success/20',
  error: 'bg-error/10 text-error border-error/20',
  info: 'bg-primary/10 text-primary border-primary/20',
}

export function ToastContainer({ toasts, onRemove }: ToastContainerProps) {
  if (toasts.length === 0) return null

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
      {toasts.map(toast => (
        <div
          key={toast.id}
          className={cn(
            'px-4 py-3 rounded-lg border text-caption animate-in fade-in slide-in-from-right',
            typeClasses[toast.type]
          )}
          role="alert"
        >
          <div className="flex items-center justify-between gap-3">
            <span>{toast.message}</span>
            <button
              onClick={() => onRemove(toast.id)}
              className="text-current opacity-60 hover:opacity-100 cursor-pointer"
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
