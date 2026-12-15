import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { AuriHero } from './AuriHero'

const env = vi.hoisted(() => ({ webgl: true }))

vi.mock('../../utils/webgl', () => ({
  supportsWebGL: () => env.webgl,
}))

// The real scene pulls in three.js and needs a GL context, so tests swap in a stub.
vi.mock('./AuriScene', () => ({
  default: function SceneStub({ onFail }: { onFail: () => void }) {
    return <button type="button" onClick={onFail}>scene-stub</button>
  },
}))

const originalMatchMedia = window.matchMedia

function setReducedMotion(matches: boolean) {
  window.matchMedia = (query: string) =>
    ({
      matches: matches && query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList
}

describe('AuriHero', () => {
  beforeEach(() => {
    env.webgl = true
    setReducedMotion(false)
  })

  afterEach(() => {
    window.matchMedia = originalMatchMedia
  })

  it('renders the 3D scene when WebGL is available and motion is allowed', async () => {
    render(<AuriHero size={160} />)
    expect(await screen.findByText('scene-stub')).toBeInTheDocument()
  })

  it('falls back to the PNG pose when WebGL is unavailable', () => {
    env.webgl = false
    render(<AuriHero size={160} />)
    expect(screen.getByRole('img', { name: 'Auri' })).toBeInTheDocument()
    expect(screen.queryByText('scene-stub')).not.toBeInTheDocument()
  })

  it('falls back to the PNG pose when prefers-reduced-motion is set', () => {
    setReducedMotion(true)
    render(<AuriHero size={160} />)
    expect(screen.getByRole('img', { name: 'Auri' })).toBeInTheDocument()
    expect(screen.queryByText('scene-stub')).not.toBeInTheDocument()
  })

  it('switches to the PNG pose when the scene reports a failure', async () => {
    render(<AuriHero size={160} />)
    fireEvent.click(await screen.findByText('scene-stub'))
    expect(screen.queryByText('scene-stub')).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Auri' })).toBeInTheDocument()
  })
})
