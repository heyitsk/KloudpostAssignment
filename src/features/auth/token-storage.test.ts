import { describe, expect, it } from 'vitest'
import { makeTestJwt } from '@/test/jwt'
import {
  TOKEN_EXPIRY_SKEW_MS,
  TOKEN_STORAGE_KEY,
  isSessionExpired,
  readStoredSession,
  sessionFromToken,
  tokenStorage,
} from './token-storage'

describe('sessionFromToken', () => {
  it('decodes user claims and expiry from a JWT', () => {
    const token = makeTestJwt({ sub: 'u-42', email: 'ana@example.com', name: 'Ana Gómez', role: 'viewer' })
    const session = sessionFromToken(token)

    expect(session?.token).toBe(token)
    expect(session?.user).toEqual({ id: 'u-42', email: 'ana@example.com', name: 'Ana Gómez', role: 'viewer' })
    expect(session?.expiresAt).toBeGreaterThan(Date.now())
  })

  it('falls back to the email when the name claim is missing', () => {
    expect(sessionFromToken(makeTestJwt({ name: '' }))?.user.name).toBe('test@test.com')
  })

  it.each(['', 'not-a-jwt', 'a.b', 'a.%%%.c', `x.${btoa('{"sub":"1"}')}.y`])(
    'returns null for malformed or exp-less token %j',
    (token) => {
      expect(sessionFromToken(token)).toBeNull()
    },
  )
})

describe('isSessionExpired', () => {
  const now = 1_000_000_000_000

  it('treats tokens inside the skew window as expired', () => {
    expect(isSessionExpired({ expiresAt: now + TOKEN_EXPIRY_SKEW_MS - 1 }, now)).toBe(true)
    expect(isSessionExpired({ expiresAt: now + TOKEN_EXPIRY_SKEW_MS + 1_000 }, now)).toBe(false)
  })
})

describe('readStoredSession', () => {
  it('returns the stored session when the token is valid', () => {
    const token = makeTestJwt()
    tokenStorage.set(token)
    expect(readStoredSession()?.token).toBe(token)
  })

  it('clears an expired token from storage', () => {
    tokenStorage.set(makeTestJwt({}, -60))
    expect(readStoredSession()).toBeNull()
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })

  it('clears a malformed token from storage', () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'garbage')
    expect(readStoredSession()).toBeNull()
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })
})
