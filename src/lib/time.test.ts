import { describe, expect, it } from 'vitest'
import { addDays, dayWindow, formatDwell, todayIn } from './time'

describe('dayWindow', () => {
  it('reproduces the Figma reference request window for Tokyo Station (Asia/Tokyo)', () => {
    expect(dayWindow('2025-12-10', 'Asia/Tokyo')).toEqual({ fromUtc: 1765292400000, toUtc: 1765378799999 })
  })

  it('uses the site timezone, not the browser one', () => {
    const { fromUtc, toUtc } = dayWindow('2026-12-16', 'Asia/Dubai')
    expect(new Date(fromUtc).toISOString()).toBe('2026-12-15T20:00:00.000Z')
    expect(toUtc - fromUtc).toBe(86_399_999)
  })

  it('handles DST days (23-hour day in Los Angeles)', () => {
    const { fromUtc, toUtc } = dayWindow('2026-03-08', 'America/Los_Angeles')
    expect(new Date(fromUtc).toISOString()).toBe('2026-03-08T08:00:00.000Z')
    expect(toUtc - fromUtc + 1).toBe(23 * 3_600_000)
  })
})

describe('date helpers', () => {
  it('finds the current day in a timezone', () => {
    const instant = Date.UTC(2026, 11, 15, 20, 39) // 05:39 on the 16th in Tokyo
    expect(todayIn('Asia/Tokyo', instant)).toBe('2026-12-16')
    expect(todayIn('America/Los_Angeles', instant)).toBe('2026-12-15')
  })

  it('adds days across month boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('formats dwell minutes like the design', () => {
    expect(formatDwell(8.5)).toBe('08min 30sec')
    expect(formatDwell(22.35)).toBe('22min 21sec')
    expect(formatDwell(0)).toBe('00min 00sec')
    expect(formatDwell(75)).toBe('1h 15min')
  })
})
