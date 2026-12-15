import type { TimeWindow } from '@/lib/time'
import { apiRequest } from './client'

/**
 * Body shared by every analytics endpoint. Times are epoch milliseconds sent as
 * numbers (Swagger types them as `number`; the Figma cURLs quote them as strings).
 */
export interface AnalyticsQuery extends TimeWindow {
  siteId: string
}

export interface FootfallResponse extends AnalyticsQuery {
  /** Number of entry events in the window (not unique visitors). */
  footfall: number
}

export interface DwellResponse extends AnalyticsQuery {
  /** Average dwell in minutes, rounded to 2 decimals. */
  avgDwellMinutes: number
  /** Number of dwell events considered. */
  dwellRecords: number
}

export interface OccupancyBucket {
  /** Bucket start, epoch ms. */
  utc: number
  /** Bucket start in the site's local time, as formatted by the server. */
  local: string
  avg: number
}

export interface OccupancyResponse {
  siteId?: string
  timezone?: string
  buckets: OccupancyBucket[]
}

export interface DemographicsBucket {
  utc: number
  local: string
  male: number
  female: number
}

export interface DemographicsResponse {
  siteId?: string
  timezone?: string
  buckets: DemographicsBucket[]
}

export interface EntryExitQuery extends AnalyticsQuery {
  /** Default 50 on the server. */
  pageSize?: number
  /** 1-based. */
  pageNumber?: number
}

export interface EntryExitRecord {
  personId: string
  personName: string
  /** Present on staging though Swagger omits it. */
  gender?: 'male' | 'female' | string
  zoneId: string
  zoneName: string
  severity: string
  entryUtc: number
  entryLocal: string
  exitUtc: number | null
  exitLocal: string | null
  dwellMinutes: number | null
}

export interface EntryExitResponse {
  siteId: string
  totalRecords: number
  totalPages: number
  pageNumber: number
  pageSize: number
  records: EntryExitRecord[]
}

const post = <T>(path: string, body: object, signal?: AbortSignal) =>
  apiRequest<T>(path, { method: 'POST', body, signal })

function toBody({ siteId, fromUtc, toUtc }: AnalyticsQuery) {
  return { siteId, fromUtc, toUtc }
}

export function getFootfall(query: AnalyticsQuery, signal?: AbortSignal) {
  return post<FootfallResponse>('/api/analytics/footfall', toBody(query), signal)
}

export function getDwell(query: AnalyticsQuery, signal?: AbortSignal) {
  return post<DwellResponse>('/api/analytics/dwell', toBody(query), signal)
}

export async function getOccupancy(query: AnalyticsQuery, signal?: AbortSignal) {
  const data = await post<OccupancyResponse>('/api/analytics/occupancy', toBody(query), signal)
  return { ...data, buckets: Array.isArray(data?.buckets) ? data.buckets : [] }
}

export async function getDemographics(query: AnalyticsQuery, signal?: AbortSignal) {
  const data = await post<DemographicsResponse>('/api/analytics/demographics', toBody(query), signal)
  return { ...data, buckets: Array.isArray(data?.buckets) ? data.buckets : [] }
}

export async function getEntryExit(
  { pageSize = 50, pageNumber = 1, ...query }: EntryExitQuery,
  signal?: AbortSignal,
) {
  const data = await post<EntryExitResponse>(
    '/api/analytics/entry-exit',
    { ...toBody(query), pageSize, pageNumber },
    signal,
  )
  return { ...data, records: Array.isArray(data?.records) ? data.records : [] }
}
