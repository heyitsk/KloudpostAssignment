import { Navigate, type RouteObject } from 'react-router'
import RouteErrorPage from '@/pages/RouteErrorPage'
import { DEFAULT_AUTHENTICATED_PATH, ProtectedRoute, PublicOnlyRoute } from './route-guards'

/** Per-route metadata read by the app shell (page heading and document title). */
export interface RouteHandle {
  title?: string
}

// Pages are code-split so the login screen doesn't download the dashboard (and vice versa).
export const routes: RouteObject[] = [
  {
    ErrorBoundary: RouteErrorPage,
    // Lazy pages load in well under a second; render nothing meanwhile (also silences the router's warning).
    HydrateFallback: () => null,
    children: [
      {
        path: '/login',
        Component: PublicOnlyRoute,
        children: [
          { index: true, lazy: () => import('@/pages/LoginPage').then((m) => ({ Component: m.default })) },
        ],
      },
      {
        path: '/',
        Component: ProtectedRoute,
        children: [
          {
            lazy: () => import('@/components/layout/AppLayout').then((m) => ({ Component: m.AppLayout })),
            children: [
              { index: true, element: <Navigate to={DEFAULT_AUTHENTICATED_PATH} replace /> },
              {
                path: 'dashboard',
                handle: { title: 'Overview' } satisfies RouteHandle,
                lazy: () => import('@/pages/OverviewPage').then((m) => ({ Component: m.default })),
              },
              {
                path: 'entries',
                handle: { title: 'Crowd Entries' } satisfies RouteHandle,
                lazy: () => import('@/pages/CrowdEntriesPage').then((m) => ({ Component: m.default })),
              },
            ],
          },
        ],
      },
      {
        path: '*',
        lazy: () => import('@/pages/NotFoundPage').then((m) => ({ Component: m.default })),
      },
    ],
  },
]
