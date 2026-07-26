import { useState, type FormEvent } from 'react'
import { useAuth } from '../../context/AuthContext'
import { updateSecret } from '../../api/adminApi'
import { Button } from '../../components/shared/Button'
import { useToast } from '../../hooks/useToast'
import { ToastContainer } from '../../components/shared/Toast'

export function SecretsPage() {
  const { token, logout } = useAuth()
  const [name, setName] = useState('')
  const [value, setValue] = useState('')
  const [loading, setLoading] = useState(false)
  const { toasts, addToast, removeToast } = useToast()

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !value.trim() || !token) return
    setLoading(true)
    const result = await updateSecret({ name: name.trim(), value: value.trim() }, token)
    setLoading(false)

    if (result.ok) {
      addToast(`Secret "${name}" actualizado correctamente`, 'success')
      setName('')
      setValue('')
    } else {
      if (result.status === 401) logout()
      else addToast(result.error, 'error')
    }
  }

  return (
    <div>
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <h2 className="text-tagline text-ink mb-2">Gestión de Secrets</h2>
      <p className="text-body text-ink-muted-80 mb-6">
        Actualiza el valor de un parámetro en AWS SSM Parameter Store.
      </p>

      <form onSubmit={handleSubmit} className="bg-canvas rounded-lg border border-hairline p-6 max-w-lg">
        <div className="mb-4">
          <label htmlFor="secret-name" className="block text-caption-strong text-ink mb-2">
            Nombre del parámetro
          </label>
          <input
            id="secret-name"
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            autoComplete="off"
            placeholder="ej: gemini-api-key-2"
            className="w-full rounded-pill bg-canvas-parchment px-5 py-3 text-body placeholder:text-ink-muted-48 focus:outline-none focus:ring-2 focus:ring-primary-focus border border-hairline"
          />
        </div>

        <div className="mb-6">
          <label htmlFor="secret-value" className="block text-caption-strong text-ink mb-2">
            Nuevo valor
          </label>
          <input
            id="secret-value"
            type="password"
            value={value}
            onChange={e => setValue(e.target.value)}
            autoComplete="off"
            placeholder="Ingresa el nuevo valor"
            className="w-full rounded-pill bg-canvas-parchment px-5 py-3 text-body placeholder:text-ink-muted-48 focus:outline-none focus:ring-2 focus:ring-primary-focus border border-hairline"
          />
        </div>

        <Button type="submit" loading={loading} disabled={!name.trim() || !value.trim()}>
          Actualizar secret
        </Button>
      </form>
    </div>
  )
}
