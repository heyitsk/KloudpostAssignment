import { describe, expect, it } from 'vitest'
import { formatClockTime, formatDwellClock, formatSex, initials, pageItems } from './format'

describe('pageItems', () => {
  it('shows every page when there are few', () => {
    expect(pageItems(1, 1)).toEqual([1])
    expect(pageItems(2, 5)).toEqual([1, 2, 3, 4, 5])
  })

  it('collapses long ranges around the current page', () => {
    expect(pageItems(1, 493)).toEqual([1, 2, 3, 'ellipsis-end', 493])
    expect(pageItems(50, 493)).toEqual([1, 'ellipsis-start', 49, 50, 51, 'ellipsis-end', 493])
    expect(pageItems(493, 493)).toEqual([1, 'ellipsis-start', 491, 492, 493])
  })

  it('fills a one-page gap instead of showing an ellipsis', () => {
    expect(pageItems(4, 10)).toEqual([1, 2, 3, 4, 5, 'ellipsis-end', 10])
    expect(pageItems(7, 10)).toEqual([1, 'ellipsis-start', 6, 7, 8, 9, 10])
  })

  it('clamps out-of-range pages and handles no pages', () => {
    expect(pageItems(99, 3)).toEqual([1, 2, 3])
    expect(pageItems(0, 3)).toEqual([1, 2, 3])
    expect(pageItems(1, 0)).toEqual([])
  })
})

describe('cell formatting', () => {
  // 2026-12-16 02:05 UTC = 11:05 in Tokyo (UTC+9)
  const utc = Date.UTC(2026, 11, 16, 2, 5)

  it('formats times as 12-hour clock in the site timezone', () => {
    expect(formatClockTime(utc, 'Asia/Tokyo')).toBe('11:05 AM')
    expect(formatClockTime(utc, 'UTC')).toBe('02:05 AM')
    expect(formatClockTime(Date.UTC(2026, 11, 16, 15, 10), 'UTC')).toBe('03:10 PM')
    expect(formatClockTime(null, 'UTC')).toBe('--')
  })

  it('formats dwell minutes as HH:MM', () => {
    expect(formatDwellClock(20)).toBe('00:20')
    expect(formatDwellClock(5.46)).toBe('00:05')
    expect(formatDwellClock(125.6)).toBe('02:06')
    expect(formatDwellClock(null)).toBe('--')
    expect(formatDwellClock(-1)).toBe('--')
  })

  it('formats sex and initials', () => {
    expect(formatSex('female')).toBe('Female')
    expect(formatSex('MALE')).toBe('Male')
    expect(formatSex(undefined)).toBe('--')
    expect(initials('Alice  Johnson')).toBe('AJ')
    expect(initials('Mary Ann Lee')).toBe('ML')
    expect(initials('Cher')).toBe('C')
    expect(initials('  ')).toBe('?')
  })
})
