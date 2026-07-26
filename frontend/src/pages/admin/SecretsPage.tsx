import { useState, type FormEvent } from 'react'
import { useAuth } from '../../context/AuthContext'
import { updateSecret } from '../../api/adminApi'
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

      <h2 className="text-[26px] font-bold text-[var(--color-text)] mb-2 tracking-[-0.4px]" style={{ fontFamily: 'var(--font-display)' }}>Gestión de Secrets</h2>
      <p className="text-base text-[var(--color-text-muted)] mb-6 leading-relaxed">
        Actualiza el valor de un parámetro en AWS SSM Parameter Store.
      </p>

      <form onSubmit={handleSubmit} className="max-w-[520px] p-[26px] rounded-[24px] glass-strong" style={{ boxShadow: 'inset 0 1px 0 var(--color-glass-highlight), 0 20px 54px rgba(0,0,0,0.34)' }}>
        <label className="block text-sm font-semibold text-[var(--color-text)] mb-2">Nombre del parámetro</label>
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          autoComplete="off"
          placeholder="ej: gemini-api-key-2"
          className="field-glass mb-[18px]"
        />

        <label className="block text-sm font-semibold text-[var(--color-text)] mb-2">Nuevo valor</label>
        <input
          type="password"
          value={value}
          onChange={e => setValue(e.target.value)}
          autoComplete="off"
          placeholder="Ingresa el nuevo valor"
          className="field-glass mb-6"
        />

        <button type="submit" disabled={loading || !name.trim() || !value.trim()} className="btn-gradient px-[26px] py-3 text-[15px]">
          {loading ? 'Actualizando...' : 'Actualizar secret'}
        </button>
      </form>
    </div>
  )
}
