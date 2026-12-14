import { createContext, useContext } from 'react'
import type { AuthUser } from './token-storage'

/** Why the user was signed out; `expired` shows a notice on the login screen. */
export type LogoutReason = 'manual' | 'expired'

export interface AuthContextValue {
  user: AuthUser | null
  isAuthenticated: boolean
  /** Set when the last sign-out happened because the session expired or was rejected. */
  sessionExpired: boolean
  login: (email: string, password: string) => Promise<AuthUser>
  logout: (reason?: LogoutReason) => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within <AuthProvider>')
  return context
}
