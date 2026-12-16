/**
 * Normalisers for Socket.IO payloads (not in Swagger). Shapes observed on staging:
 *
 *   alert:          {ts, eventId, direction: 'entry' | 'exit' | 'zone-entry' | 'zone-exit', severity,
 *                    zoneId, zoneName,
 *                    siteId, siteName, personId?, personName}
 *                   (`entry`/`exit` = crossing the venue boundary; `zone-*` = moving between zones inside)
 *   live_occupancy: {ts, siteId, siteOccupancy, zoneId, zoneOccupancy, genderCount: {male, female}}
 *
 * The parsers read those names first and tolerate a few alternatives, ignoring anything else.
 */

export type AlertAction = 'entry' | 'exit' | 'zone-entry' | 'zone-exit'
export const ALERT_ACTION_LABEL: Record<AlertAction, string> = {
  entry: 'Entry',
  exit: 'Exit',
  'zone-entry': 'Zone entry',
  'zone-exit': 'Zone exit',
}

export type AlertSeverity = 'high' | 'medium' | 'low'

export interface AlertEvent {
  id: string
  action: AlertAction | null
  zoneId: string | null
  zoneName: string | null
  siteId: string | null
  siteName: string | null
  severity: AlertSeverity | null
  personName: string | null
  /** Epoch ms of the event (or of receipt, if the payload has no time). */
  at: number
}

export interface LiveOccupancyEvent {
  siteId: string | null
  /** People currently inside the whole site. */
  count: number
  /** The zone whose change triggered the event, and its own occupancy. */
  zoneId: string | null
  zoneCount: number | null
  /** Site-wide gender split, when sent. */
  male: number | null
  female: number | null
  at: number
}

type Obj = Record<string, unknown>

const isObj = (value: unknown): value is Obj => !!value && typeof value === 'object' && !Array.isArray(value)

function str(o: Obj, ...keys: string[]): string | null {
  for (const key of keys) {
    const v = o[key]
    if (typeof v === 'string' && v) return v
    if (typeof v === 'number') return String(v)
  }
  return null
}

function num(o: Obj, ...keys: string[]): number | null {
  for (const key of keys) {
    const v = o[key]
    if (typeof v === 'number' && Number.isFinite(v)) return v
    if (typeof v === 'string' && v.trim() && Number.isFinite(Number(v))) return Number(v)
  }
  return null
}

function time(o: Obj): number {
  const n = num(o, 'ts', 'timestamp', 'utc', 'time', 'eventTime', 'at')
  if (n !== null) return n < 1e12 ? n * 1000 : n // seconds → ms
  const s = str(o, 'ts', 'timestamp', 'time', 'eventTime', 'at', 'local')
  const parsed = s ? Date.parse(s) : NaN
  return Number.isFinite(parsed) ? parsed : Date.now()
}

/** Reads a nested `{zone: {id, name}}` or flat `zoneId/zoneName` shape. */
function named(o: Obj, key: 'zone' | 'site'): { id: string | null; name: string | null } {
  const nested = o[key]
  if (isObj(nested)) {
    return { id: str(nested, `${key}Id`, 'id'), name: str(nested, 'name', `${key}Name`) }
  }
  return {
    id: str(o, `${key}Id`, `${key}_id`),
    name: str(o, `${key}Name`, `${key}_name`) ?? (typeof nested === 'string' ? nested : null),
  }
}

let alertSeq = 0

/** `'zone-exit'`, `'ZONE_EXIT'`, `'zoneExit'` → `'zone-exit'`; venue-level `'entry'`/`'exit'` stay as they are. */
export function parseAction(raw: string | null): AlertAction | null {
  const value = (raw ?? '').toLowerCase()
  const kind = value.includes('exit') ? 'exit' : value.includes('entr') ? 'entry' : null
  if (!kind) return null
  return value.includes('zone') ? `zone-${kind}` : kind
}

export function parseAlert(payload: unknown): AlertEvent | null {
  if (!isObj(payload)) return null
  const action = parseAction(str(payload, 'direction', 'action', 'type'))
  const rawSeverity = (str(payload, 'severity', 'level', 'securityLevel') ?? '').toLowerCase()
  const severity = (['high', 'medium', 'low'] as const).find((s) => s === rawSeverity) ?? null
  const zone = named(payload, 'zone')
  const site = named(payload, 'site')
  const at = time(payload)

  return {
    id: str(payload, 'eventId', 'id', 'alertId') ?? `${at}-${++alertSeq}`,
    action,
    zoneId: zone.id,
    zoneName: zone.name,
    siteId: site.id,
    siteName: site.name,
    severity,
    personName: str(payload, 'personName', 'name'),
    at,
  }
}

export function parseLiveOccupancy(payload: unknown): LiveOccupancyEvent | null {
  if (!isObj(payload)) return null
  const count = num(payload, 'siteOccupancy', 'occupancy', 'count')
  if (count === null) return null
  const genders = isObj(payload.genderCount) ? payload.genderCount : {}
  return {
    siteId: named(payload, 'site').id,
    count,
    zoneId: named(payload, 'zone').id,
    zoneCount: num(payload, 'zoneOccupancy'),
    male: num(genders, 'male'),
    female: num(genders, 'female'),
    at: time(payload),
  }
}
