import { describe, expect, it } from 'vitest'
import {
  bucketAt,
  demographicsSplit,
  elapsedBuckets,
  hourTicks,
  liveOccupancyHeadline,
  peakOccupancyHeadline,
  percentChange,
} from './metrics'

const H = 3_600_000
const DAY = 24 * H
const start = 1_797_346_800_000 // 2026-12-16 00:00 Asia/Tokyo
const occ = (avgs: number[], from = start) => avgs.map((avg, i) => ({ utc: from + i * H, local: '', avg }))

describe('percentChange', () => {
  it('computes the relative change', () => {
    expect(percentChange(110, 100)).toBeCloseTo(10)
    expect(percentChange(90, 100)).toBeCloseTo(-10)
  })

  it('has no answer without a non-zero baseline', () => {
    expect(percentChange(5, 0)).toBeNull()
    expect(percentChange(5, null)).toBeNull()
    expect(percentChange(null, 5)).toBeNull()
  })
})

describe('occupancy headlines', () => {
  it('drops buckets that have not started yet', () => {
    expect(elapsedBuckets(occ([1, 2, 3]), start + H + 1)).toHaveLength(2)
  })

  it('finds the bucket covering an instant', () => {
    expect(bucketAt(occ([1, 2, 3]), start + 2 * H + 5)?.avg).toBe(3)
    expect(bucketAt(occ([1]), start + 2 * H)).toBeUndefined()
  })

  it('prefers the live socket value and compares with the same hour yesterday', () => {
    const today = occ([100, 120])
    const yesterday = occ([80, 90], start - DAY)
    const now = start + H + 10 * 60_000
    expect(liveOccupancyHeadline(today, yesterday, now, 130)).toEqual({ value: 130, previous: 90 })
    expect(liveOccupancyHeadline(today, yesterday, now, null)).toEqual({ value: 120, previous: 90 })
  })

  it('uses the peak hour for past days', () => {
    expect(peakOccupancyHeadline(occ([10, 40.6, 20]), occ([5, 7]))).toEqual({ value: 41, previous: 7 })
    expect(peakOccupancyHeadline([], [])).toEqual({ value: null, previous: null })
  })
})

describe('demographicsSplit', () => {
  it('turns hourly buckets into whole percentages that sum to 100', () => {
    const buckets = [
      { utc: start, local: '', male: 50, female: 66.7 },
      { utc: start + H, local: '', male: 49, female: 64 },
    ]
    expect(demographicsSplit(buckets)).toMatchObject({ malePct: 43, femalePct: 57 })
  })

  it('reports zeros for an empty day', () => {
    expect(demographicsSplit([])).toMatchObject({ total: 0, malePct: 0, femalePct: 0 })
  })
})

describe('hourTicks', () => {
  it('spaces ticks across the whole day', () => {
    const ticks = hourTicks(start, start + DAY - 1, 2)
    expect(ticks).toHaveLength(12)
    expect(ticks[1] - ticks[0]).toBe(2 * H)
  })
})
