import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { login as loginRequest } from '@/lib/api/auth'
import { ApiError, setUnauthorizedHandler } from '@/lib/api/client'
import { AuthContext, type AuthContextValue, type LogoutReason } from './auth-context'
import {
  TOKEN_EXPIRY_SKEW_MS,
  TOKEN_STORAGE_KEY,
  isSessionExpired,
  readStoredSession,
  sessionFromToken,
  tokenStorage,
  type Session,
} from './token-storage'

/** setTimeout overflows above ~24.8 days; clamp so a long-lived token cannot fire instantly. */
const MAX_TIMEOUT_MS = 2_147_483_647

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>(readStoredSession)
  const [sessionExpired, setSessionExpired] = useState(false)

  const endSession = useCallback(
    (reason: LogoutReason) => {
      setSession(null)
      setSessionExpired(reason === 'expired')
      queryClient.clear()
    },
    [queryClient],
  )

  const logout = useCallback(
    (reason: LogoutReason = 'manual') => {
      tokenStorage.clear()
      endSession(reason)
    },
    [endSession],
  )

  const login = useCallback(async (email: string, password: string) => {
    const { token } = await loginRequest({ email, password })
    const next = sessionFromToken(token)
    if (!next || isSessionExpired(next)) {
      throw new ApiError(500, 'Received an invalid session token')
    }
    tokenStorage.set(token)
    setSession(next)
    setSessionExpired(false)
    return next.user
  }, [])

  // Any authenticated request rejected with 401/403 means the token is no longer valid.
  useEffect(() => setUnauthorizedHandler(() => logout('expired')), [logout])

  // Sign out automatically when the token expires.
  useEffect(() => {
    if (!session) return
    const delay = session.expiresAt - TOKEN_EXPIRY_SKEW_MS - Date.now()
    const timer = window.setTimeout(() => logout('expired'), Math.min(Math.max(delay, 0), MAX_TIMEOUT_MS))
    return () => window.clearTimeout(timer)
  }, [session, logout])

  // Timers are throttled in background tabs, so re-check when the tab becomes visible again.
  useEffect(() => {
    if (!session) return
    const onVisible = () => {
      if (document.visibilityState === 'visible' && isSessionExpired(session)) logout('expired')
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [session, logout])

  // Keep tabs in sync: signing in or out in one tab applies to all of them.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== TOKEN_STORAGE_KEY) return
      const next = readStoredSession()
      if (next) {
        setSession((current) => (current?.token === next.token ? current : next))
        setSessionExpired(false)
      } else {
        endSession('manual')
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [endSession])

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      isAuthenticated: session !== null,
      sessionExpired,
      login,
      logout,
    }),
    [session, sessionExpired, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
