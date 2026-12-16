import { formatInZone } from '@/lib/time'

export const EMPTY_CELL = '--'

/** `11:05 AM` in the site's timezone. */
export function formatClockTime(epochMs: number | null | undefined, timeZone: string): string {
  if (epochMs == null || !Number.isFinite(epochMs)) return EMPTY_CELL
  return formatInZone(epochMs, timeZone, { hour: '2-digit', minute: '2-digit', hour12: true })
    .replace(/\b(am|pm)\b/i, (m) => m.toUpperCase())
}

/** Dwell as the design's `HH:MM` (`00:20` = 20 minutes). Rounds to the nearest minute. */
export function formatDwellClock(minutes: number | null | undefined): string {
  if (minutes == null || !Number.isFinite(minutes) || minutes < 0) return EMPTY_CELL
  const total = Math.round(minutes)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`
}

/** `female` → `Female`; anything missing shows the empty-cell dash. */
export function formatSex(gender: string | null | undefined): string {
  if (!gender) return EMPTY_CELL
  return gender.charAt(0).toUpperCase() + gender.slice(1).toLowerCase()
}

/** Up to two initials: `Alice Johnson` → `AJ`, `Cher` → `C`. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  const first = words[0][0]
  const last = words.length > 1 ? words[words.length - 1][0] : ''
  return (first + last).toUpperCase()
}

export type PageItem = number | 'ellipsis-start' | 'ellipsis-end'

/**
 * Page buttons to show: first, last, and a window around the current page, with
 * ellipses for gaps. A gap of a single page shows that page instead of an ellipsis.
 * `pageItems(1, 493)` → `[1, 2, 3, 'ellipsis-end', 493]`.
 */
export function pageItems(current: number, total: number, siblings = 1): PageItem[] {
  if (total <= 0) return []
  const page = Math.min(Math.max(1, current), total)
  // Keep the window the same width at the edges (1 2 3 … rather than 1 2 …).
  const width = siblings * 2 + 1
  let start = Math.max(1, page - siblings)
  let end = Math.min(total, start + width - 1)
  start = Math.max(1, end - width + 1)

  const items: PageItem[] = []
  if (start > 1) {
    items.push(1)
    if (start === 3) items.push(2)
    else if (start > 3) items.push('ellipsis-start')
  }
  for (let n = start; n <= end; n++) items.push(n)
  if (end < total) {
    if (end === total - 2) items.push(total - 1)
    else if (end < total - 2) items.push('ellipsis-end')
    items.push(total)
  }
  return items
}
