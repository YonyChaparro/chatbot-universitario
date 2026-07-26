import { useState, type KeyboardEvent } from 'react'

interface ChatInputProps {
  onSend: (text: string) => void
  disabled: boolean
}

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [value, setValue] = useState('')

  const handleSubmit = () => {
    const text = value.trim()
    if (!text || disabled) return
    onSend(text)
    setValue('')
  }

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div className="max-w-[820px] mx-auto">
      <div
        className="flex items-end gap-3 px-5 py-2.5 pr-2.5 rounded-[26px] glass-strong"
        style={{ boxShadow: 'inset 0 1px 0 var(--color-glass-highlight), 0 18px 50px rgba(0,0,0,0.32)' }}
      >
        <textarea
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder="Escribe tu pregunta..."
          rows={1}
          className="flex-1 resize-none border-none outline-none bg-transparent text-[var(--color-text)] text-base leading-relaxed py-2.5 max-h-[120px] placeholder:text-[var(--color-text-faint)] disabled:opacity-50"
          aria-label="Escribe tu pregunta"
        />
        <button
          onClick={handleSubmit}
          disabled={disabled || !value.trim()}
          aria-label="Enviar mensaje"
          className="flex-shrink-0 w-[46px] h-[46px] rounded-[15px] gradient-accent gradient-glow text-white flex items-center justify-center cursor-pointer transition-transform hover:-translate-y-0.5 hover:scale-[1.04] active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="22" y1="2" x2="11" y2="13" />
            <polygon points="22 2 15 22 11 13 2 9 22 2" />
          </svg>
        </button>
      </div>
    </div>
  )
}
