import { apiRequest } from './client'

export type SecurityLevel = 'high' | 'medium' | 'low'

export interface Zone {
  zoneId: string
  name: string
  securityLevel: SecurityLevel | string
}

export interface Site {
  siteId: string
  name: string
  /** IANA timezone, e.g. `Asia/Dubai`. Day windows are computed in it. */
  timezone: string
  country: string
  city: string
  zones: Zone[]
}

export function getSites(signal?: AbortSignal): Promise<Site[]> {
  return apiRequest<Site[]>('/api/sites', { signal }).then((sites) => (Array.isArray(sites) ? sites : []))
}
