const DEFAULT_API_BASE_URL = 'https://hiring-dev.internal.kloudspot.com'

/** Runtime configuration, resolved once at startup from Vite env vars. */
export const env = {
  /** Base URL of the backend (REST API and Socket.IO), without a trailing slash. */
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/+$/, ''),
} as const
