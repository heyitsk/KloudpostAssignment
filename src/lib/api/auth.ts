import { ApiError, apiRequest } from './client'

export interface LoginCredentials {
  email: string
  password: string
}

export interface LoginResponse {
  token: string
}

export async function login(credentials: LoginCredentials): Promise<LoginResponse> {
  const response = await apiRequest<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: credentials,
    auth: false,
  })

  if (!response || typeof response.token !== 'string' || !response.token) {
    throw new ApiError(500, 'Unexpected response from the server')
  }
  return response
}
