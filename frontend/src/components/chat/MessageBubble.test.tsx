import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MessageBubble } from './MessageBubble'
import type { ChatMessage } from '../../types/chat'

const base: Omit<ChatMessage, 'role' | 'status' | 'content'> = { id: '1', timestamp: 0 }

describe('MessageBubble sources', () => {
  it('renders each source as a chip with its full label', () => {
    const code = 'AUX-2026-INGENIERIA-SISTEMAS-TUTORIAS-CON-INGENIO-0001'
    render(
      <MessageBubble
        message={{ ...base, role: 'assistant', status: 'sent', content: 'Respuesta', sources: [code, 'MON-02'] }}
      />
    )
    expect(screen.getByText(code)).toBeInTheDocument()
    expect(screen.getByText('MON-02')).toBeInTheDocument()
    expect(screen.getByText('Fuentes:')).toBeInTheDocument()
  })

  it('deduplicates repeated source labels', () => {
    render(
      <MessageBubble
        message={{ ...base, role: 'assistant', status: 'sent', content: 'R', sources: ['doc-1', 'doc-1'] }}
      />
    )
    expect(screen.getAllByText('doc-1')).toHaveLength(1)
  })

  it('does not render the sources row when the list is empty', () => {
    render(<MessageBubble message={{ ...base, role: 'assistant', status: 'sent', content: 'R', sources: [] }} />)
    expect(screen.queryByText('Fuentes:')).not.toBeInTheDocument()
  })
})

describe('MessageBubble loading and error states', () => {
  it('shows the searching text while pending', () => {
    render(<MessageBubble message={{ ...base, role: 'assistant', status: 'sending', content: '' }} />)
    expect(screen.getByRole('status')).toHaveTextContent('Auri está buscando en las convocatorias…')
  })

  it('shows the error text and a retry button that calls onRetry', () => {
    const onRetry = vi.fn()
    render(
      <MessageBubble
        message={{ ...base, role: 'assistant', status: 'error', content: '', errorMessage: 'No pude completar la consulta. Intenta de nuevo.' }}
        onRetry={onRetry}
      />
    )
    expect(screen.getByText('No pude completar la consulta. Intenta de nuevo.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('hides the retry button when no onRetry is given', () => {
    render(<MessageBubble message={{ ...base, role: 'assistant', status: 'error', content: '', errorMessage: 'x' }} />)
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument()
  })
})
