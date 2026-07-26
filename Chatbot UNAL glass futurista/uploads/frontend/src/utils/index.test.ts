import { describe, it, expect, vi, afterEach } from 'vitest'
import { formatDate, decodeJwt, isTokenExpired, cn } from './index'

describe('formatDate', () => {
  it('returns "—" for null', () => {
    expect(formatDate(null)).toBe('—')
  })

  it('returns "—" for invalid ISO string', () => {
    expect(formatDate('not-a-date')).toBe('—')
  })

  it('formats a valid ISO date string', () => {
    const result = formatDate('2026-07-24T17:00:27.533602+00:00')
    // Should contain the date components
    expect(result).toContain('2026')
    expect(result).toContain('jul')
  })

  it('returns "—" for empty string', () => {
    expect(formatDate('')).toBe('—')
  })
})

describe('decodeJwt', () => {
  it('decodes a valid JWT payload', () => {
    // header.payload.signature
    const payload = { sub: 'admin', exp: 1753488000 }
    const encodedPayload = btoa(JSON.stringify(payload))
    const token = `eyJhbGciOiJIUzI1NiJ9.${encodedPayload}.signature`

    const result = decodeJwt(token)
    expect(result).toEqual(payload)
  })

  it('returns null for invalid token (not 3 parts)', () => {
    expect(decodeJwt('invalid')).toBeNull()
    expect(decodeJwt('a.b')).toBeNull()
  })

  it('returns null for malformed base64', () => {
    expect(decodeJwt('a.!!!invalid-base64!!!.c')).toBeNull()
  })
})

describe('isTokenExpired', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns true for expired token', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-08-01T00:00:00Z'))

    const payload = { sub: 'admin', exp: Math.floor(new Date('2026-07-01T00:00:00Z').getTime() / 1000) }
    const token = `x.${btoa(JSON.stringify(payload))}.x`

    expect(isTokenExpired(token)).toBe(true)
  })

  it('returns false for valid (not expired) token', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-07-25T12:00:00Z'))

    const payload = { sub: 'admin', exp: Math.floor(new Date('2026-07-25T20:00:00Z').getTime() / 1000) }
    const token = `x.${btoa(JSON.stringify(payload))}.x`

    expect(isTokenExpired(token)).toBe(false)
  })

  it('returns true for invalid token', () => {
    expect(isTokenExpired('garbage')).toBe(true)
  })
})

describe('cn', () => {
  it('concatenates truthy strings', () => {
    expect(cn('a', 'b', 'c')).toBe('a b c')
  })

  it('filters out falsy values', () => {
    expect(cn('a', false, null, undefined, '', 'b')).toBe('a b')
  })

  it('returns empty string for no truthy args', () => {
    expect(cn(false, null, undefined)).toBe('')
  })
})
