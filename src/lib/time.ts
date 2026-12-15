/**
 * Day windows in a site's timezone.
 *
 * The analytics API takes `[fromUtc, toUtc]` as epoch milliseconds, and the reference
 * requests cover exactly one local day: midnight to midnight − 1 ms in the *site's*
 * timezone (not the browser's).
 */

export const DAY_MS = 86_400_000

/** A calendar day, `YYYY-MM-DD`. */
export type IsoDate = string

export interface TimeWindow {
  fromUtc: number
  toUtc: number
}

const partsFormatterCache = new Map<string, Intl.DateTimeFormat>()

function partsFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = partsFormatterCache.get(timeZone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    partsFormatterCache.set(timeZone, formatter)
  }
  return formatter
}

function zonedParts(epochMs: number, timeZone: string) {
  const parts: Record<string, number> = {}
  for (const { type, value } of partsFormatter(timeZone).formatToParts(epochMs)) {
    if (type !== 'literal') parts[type] = Number(value)
  }
  return parts as Record<'year' | 'month' | 'day' | 'hour' | 'minute' | 'second', number>
}

/** Offset of `timeZone` from UTC at `epochMs`, in milliseconds (e.g. +4h for Asia/Dubai). */
export function timeZoneOffsetMs(epochMs: number, timeZone: string): number {
  const p = zonedParts(epochMs, timeZone)
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
  return asUtc - Math.floor(epochMs / 1000) * 1000
}

/** Epoch ms of local midnight that starts `date` in `timeZone`. */
export function startOfDayUtc(date: IsoDate, timeZone: string): number {
  const [year, month, day] = date.split('-').map(Number)
  const naive = Date.UTC(year, month - 1, day)
  // Two passes settle the offset on DST transition days.
  let guess = naive - timeZoneOffsetMs(naive, timeZone)
  guess = naive - timeZoneOffsetMs(guess, timeZone)
  return guess
}

/** The full local day as an inclusive window: `[midnight, next midnight − 1ms]`. */
export function dayWindow(date: IsoDate, timeZone: string): TimeWindow {
  const fromUtc = startOfDayUtc(date, timeZone)
  const toUtc = startOfDayUtc(addDays(date, 1), timeZone) - 1
  return { fromUtc, toUtc }
}

/** The calendar day it currently is in `timeZone`. */
export function todayIn(timeZone: string, now: number = Date.now()): IsoDate {
  const p = zonedParts(now, timeZone)
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}

/** Formats minutes as the design's `08min 30sec`. */
export function formatDwell(minutes: number): string {
  const totalSeconds = Math.max(0, Math.round(minutes * 60))
  const hours = Math.floor(totalSeconds / 3600)
  const mins = Math.floor((totalSeconds % 3600) / 60)
  const secs = totalSeconds % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return hours > 0 ? `${hours}h ${pad(mins)}min` : `${pad(mins)}min ${pad(secs)}sec`
}

/** Browser timezone, used until the site's timezone is known. */
export function browserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
}

const formatterCache = new Map<string, Intl.DateTimeFormat>()

/** Formats an instant in `timeZone` (cached formatters; locale `en-GB` gives 24-hour times). */
export function formatInZone(epochMs: number, timeZone: string, options: Intl.DateTimeFormatOptions): string {
  const key = `${timeZone}|${JSON.stringify(options)}`
  let formatter = formatterCache.get(key)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-GB', { timeZone, ...options })
    formatterCache.set(key, formatter)
  }
  return formatter.format(epochMs)
}

/** `16:00` in the site's timezone. */
export function formatHour(epochMs: number, timeZone: string): string {
  return formatInZone(epochMs, timeZone, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
}

/** `16 Dec 2026` for a calendar day. */
export function formatDay(date: IsoDate): string {
  const [year, month, day] = date.split('-').map(Number)
  return formatInZone(Date.UTC(year, month - 1, day), 'UTC', { day: 'numeric', month: 'short', year: 'numeric' })
}
