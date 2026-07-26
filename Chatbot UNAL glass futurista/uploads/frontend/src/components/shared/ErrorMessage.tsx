import { Button } from './Button'

interface ErrorMessageProps {
  message: string
  onRetry?: () => void
}

export function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
  return (
    <div className="rounded-lg bg-error/5 border border-error/10 p-4 text-center">
      <p className="text-caption text-error">{message}</p>
      {onRetry && (
        <Button variant="ghost" onClick={onRetry} className="mt-3 text-caption">
          Reintentar
        </Button>
      )}
    </div>
  )
}
