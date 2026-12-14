import { env } from '@/config/env'
import { tokenStorage } from '@/features/auth/token-storage'

/** Error thrown for any failed API call. `status` is 0 when the request never reached the server. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type UnauthorizedHandler = () => void

let unauthorizedHandler: UnauthorizedHandler | null = null

/**
 * Registers the callback run when an authenticated request is rejected (401/403),
 * i.e. the token is missing, invalid or expired. Returns an unregister function.
 */
export function setUnauthorizedHandler(handler: UnauthorizedHandler): () => void {
  unauthorizedHandler = handler
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST'
  body?: unknown
  /** Attach the bearer token (default `true`). */
  auth?: boolean
  signal?: AbortSignal
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

function extractErrorMessage(body: unknown): string | null {
  if (body && typeof body === 'object') {
    const { errorMessage, message } = body as Record<string, unknown>
    if (typeof errorMessage === 'string' && errorMessage) return errorMessage
    if (typeof message === 'string' && message) return message
  }
  return typeof body === 'string' && body ? body : null
}

export async function apiRequest<T>(
  path: string,
  { method = 'GET', body, auth = true, signal }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth) {
    const token = tokenStorage.get()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  let response: Response
  try {
    response = await fetch(`${env.apiBaseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(0, 'Unable to reach the server')
  }

  const data = await parseBody(response)

  if (!response.ok) {
    if (auth && (response.status === 401 || response.status === 403)) {
      unauthorizedHandler?.()
    }
    throw new ApiError(
      response.status,
      extractErrorMessage(data) ?? (response.statusText || 'Request failed'),
    )
  }

  return data as T
}
