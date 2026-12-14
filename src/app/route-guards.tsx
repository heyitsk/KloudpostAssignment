import { Navigate, Outlet, useLocation, type Location } from 'react-router'
import { useAuth } from '@/features/auth/auth-context'

export const DEFAULT_AUTHENTICATED_PATH = '/dashboard'

interface RedirectState {
  from?: Pick<Location, 'pathname' | 'search' | 'hash'>
}

/** Only lets authenticated users through; others go to /login and come back afterwards. */
export function ProtectedRoute() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    const state: RedirectState = { from: location }
    return <Navigate to="/login" replace state={state} />
  }
  return <Outlet />
}

/** Keeps signed-in users away from /login, returning them to where they were heading. */
export function PublicOnlyRoute() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (isAuthenticated) {
    const from = (location.state as RedirectState | null)?.from
    const target =
      from && from.pathname !== '/login'
        ? `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`
        : DEFAULT_AUTHENTICATED_PATH
    return <Navigate to={target} replace />
  }
  return <Outlet />
}
