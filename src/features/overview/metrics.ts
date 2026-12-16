import type { DemographicsBucket, OccupancyBucket } from '@/lib/api/analytics'
import { DAY_MS } from '@/lib/time'

const HOUR_MS = 3_600_000

/** Relative change in percent, or `null` when there is no baseline to compare with. */
export function percentChange(current: number | null | undefined, previous: number | null | undefined): number | null {
  if (current == null || previous == null || !Number.isFinite(current) || !Number.isFinite(previous)) return null
  if (previous === 0) return null
  return ((current - previous) / previous) * 100
}

/** Buckets that have started by `now`; later hours come back as zeros and must not be plotted. */
export function elapsedBuckets<T extends { utc: number }>(buckets: T[], now: number): T[] {
  return buckets.filter((bucket) => bucket.utc <= now)
}

/** The bucket covering `instant`, if any. */
export function bucketAt<T extends { utc: number }>(buckets: T[], instant: number): T | undefined {
  return buckets.find((bucket) => bucket.utc <= instant && instant < bucket.utc + HOUR_MS)
}

export interface OccupancyHeadline {
  value: number | null
  /** Same moment on the previous day, for the comparison line. */
  previous: number | null
}

/**
 * Today: the latest socket value if one has arrived, otherwise the current hour's
 * average. Compared with the same hour yesterday.
 */
export function liveOccupancyHeadline(
  today: OccupancyBucket[],
  yesterday: OccupancyBucket[],
  now: number,
  live: number | null,
): OccupancyHeadline {
  const current = bucketAt(today, now)
  const value = live ?? (current ? Math.round(current.avg) : null)
  const prior = bucketAt(yesterday, now - DAY_MS)
  return { value, previous: prior ? Math.round(prior.avg) : null }
}

/** Past days: the busiest hour, compared with the previous day's busiest hour. */
export function peakOccupancyHeadline(day: OccupancyBucket[], previousDay: OccupancyBucket[]): OccupancyHeadline {
  const peak = (buckets: OccupancyBucket[]) =>
    buckets.length ? Math.round(Math.max(...buckets.map((b) => b.avg))) : null
  return { value: peak(day), previous: peak(previousDay) }
}

export interface GenderSplit {
  male: number
  female: number
  total: number
  /** Whole percentages that add up to 100 (0/0 when there is no data). */
  malePct: number
  femalePct: number
}

export function genderSplit(male: number, female: number): GenderSplit {
  const total = male + female
  if (total <= 0) return { male: 0, female: 0, total: 0, malePct: 0, femalePct: 0 }
  const malePct = Math.round((male / total) * 100)
  return { male, female, total, malePct, femalePct: 100 - malePct }
}

/** Split across the elapsed part of the day (hourly buckets are averages, so this is a ratio, not a head count). */
export function demographicsSplit(buckets: DemographicsBucket[]): GenderSplit {
  let male = 0
  let female = 0
  for (const bucket of buckets) {
    male += bucket.male
    female += bucket.female
  }
  return genderSplit(male, female)
}

/**
 * Today's buckets with the current hour taken from the latest live gender reading (the socket's
 * `live_occupancy.genderCount`), so the split moves in real time. Unchanged when there is no
 * reading or it falls outside the buckets.
 */
export function withLiveGenderReading(
  buckets: DemographicsBucket[],
  reading: { at: number; male: number | null; female: number | null } | null,
): DemographicsBucket[] {
  if (!reading || reading.male === null || reading.female === null) return buckets
  const current = bucketAt(buckets, reading.at)
  if (!current) return buckets
  return buckets.map((b) => (b === current ? { ...b, male: reading.male!, female: reading.female! } : b))
}

/** Axis ticks every `stepHours` from the start of the day (inclusive) up to its end. */
export function hourTicks(fromUtc: number, toUtc: number, stepHours: number): number[] {
  const ticks: number[] = []
  for (let t = fromUtc; t <= toUtc; t += stepHours * HOUR_MS) ticks.push(t)
  return ticks
}
