/**
 * Persists the JWT and derives the signed-in user from its claims.
 *
 * The backend returns the token in the response body (no cookies), so it is kept in
 * localStorage. It is never logged, never put in a URL, and is discarded as soon as it
 * is malformed or expired.
 */

export const TOKEN_STORAGE_KEY = 'cms.auth.token'

/** Treat the token as expired slightly early so requests never race the real expiry. */
export const TOKEN_EXPIRY_SKEW_MS = 30_000

export interface AuthUser {
  id: string
  email: string
  name: string
  role: string
}

export interface Session {
  token: string
  user: AuthUser
  /** Expiry as epoch milliseconds. */
  expiresAt: number
}

/** Fallback for when localStorage is unavailable (blocked, private mode, quota): the session lasts until reload. */
let memoryToken: string | null = null

export const tokenStorage = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY) ?? memoryToken
    } catch {
      return memoryToken
    }
  },
  set(token: string): void {
    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, token)
      memoryToken = null
    } catch {
      memoryToken = token
    }
  },
  clear(): void {
    memoryToken = null
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
    } catch {
      // Storage unavailable: nothing persisted to clear.
    }
  },
}

function decodeBase64Url(segment: string): string {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
  const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

/**
 * Builds a session from a JWT. Returns `null` if the token is malformed or has no expiry.
 * The signature is not verified here; the backend does that on every request.
 */
export function sessionFromToken(token: string): Session | null {
  const parts = token.split('.')
  if (parts.length !== 3) return null

  try {
    const claims = JSON.parse(decodeBase64Url(parts[1])) as Record<string, unknown>
    if (typeof claims.exp !== 'number') return null

    const email = typeof claims.email === 'string' ? claims.email : ''
    return {
      token,
      expiresAt: claims.exp * 1000,
      user: {
        id: typeof claims.sub === 'string' ? claims.sub : '',
        email,
        name: typeof claims.name === 'string' && claims.name ? claims.name : email,
        role: typeof claims.role === 'string' ? claims.role : '',
      },
    }
  } catch {
    return null
  }
}

export function isSessionExpired(
  session: Pick<Session, 'expiresAt'>,
  now: number = Date.now(),
): boolean {
  return session.expiresAt - TOKEN_EXPIRY_SKEW_MS <= now
}

/** Reads the stored token and returns a valid session, clearing storage if it is unusable. */
export function readStoredSession(): Session | null {
  const token = tokenStorage.get()
  if (!token) return null

  const session = sessionFromToken(token)
  if (!session || isSessionExpired(session)) {
    tokenStorage.clear()
    return null
  }
  return session
}
