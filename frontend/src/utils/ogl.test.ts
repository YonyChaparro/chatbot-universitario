import { describe, it, expect, vi } from 'vitest'
import { createOglRenderer } from './ogl'

describe('createOglRenderer', () => {
  it('returns null instead of throwing when no WebGL context exists', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => createOglRenderer({ alpha: true })).not.toThrow()
    expect(createOglRenderer({ alpha: true })).toBeNull()
    vi.restoreAllMocks()
  })
})
