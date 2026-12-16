import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { SelectedDay } from '@/features/day/use-selected-day'
import { useRealtime } from '@/features/realtime/realtime-context'
import { getEntryExit } from '@/lib/api/analytics'
import type { Site } from '@/lib/api/sites'
import { dayWindow } from '@/lib/time'

export const ENTRIES_PAGE_SIZE = 10
/** Alerts refresh today's entries; this interval only runs while the socket is disconnected. */
const FALLBACK_REFRESH_MS = 60_000

/** `?page=` as a positive integer; anything else is page 1. */
function parsePage(raw: string | null): number {
  const n = Number(raw)
  return Number.isInteger(n) && n >= 1 ? n : 1
}

/** The `?page=` search param, with a setter and an `href` builder for page links. */
export function usePageParam() {
  const [params, setParams] = useSearchParams()
  const page = parsePage(params.get('page'))

  const withPage = useCallback((current: URLSearchParams, target: number) => {
    const updated = new URLSearchParams(current)
    if (target <= 1) updated.delete('page')
    else updated.set('page', String(target))
    return updated
  }, [])

  const setPage = useCallback(
    (target: number, options?: { replace?: boolean }) =>
      setParams((current) => withPage(current, target), { replace: options?.replace }),
    [setParams, withPage],
  )

  const hrefFor = useCallback(
    (target: number) => {
      const search = withPage(params, target).toString()
      return search ? `?${search}` : '?'
    },
    [params, withPage],
  )

  return { page, setPage, hrefFor }
}

/** Going to another site starts again at page 1. */
export function useResetPageOnSiteChange(siteId: string | undefined) {
  const { setPage } = usePageParam()
  const previous = useRef(siteId)
  useEffect(() => {
    if (previous.current && siteId && previous.current !== siteId) setPage(1, { replace: true })
    previous.current = siteId
  }, [siteId, setPage])
}

/**
 * One page of entry/exit sessions for a site and day.
 *
 * The API returns newest entries first, so on a live day every new arrival would push rows
 * onto the next page. To keep pages stable, today's view is frozen at a snapshot time (the
 * window ends there; the API filters on entry time). Rows inside the snapshot still refresh,
 * so exits and dwell times fill in. A second, tiny query counts entries since the snapshot,
 * and `showLatest()` moves the snapshot to now.
 *
 * Mount the caller with `key={siteId + date}` so a new site or day starts a fresh snapshot.
 */
export function useCrowdEntries(site: Site, day: SelectedDay) {
  const { page, setPage, hrefFor } = usePageParam()
  const [snapshotAt, setSnapshotAt] = useState(() => Date.now())
  const live = useRealtime().status === 'connected'
  const fallbackInterval = day.isToday && !live ? FALLBACK_REFRESH_MS : false

  const range = useMemo(() => dayWindow(day.date, site.timezone), [site.timezone, day.date])
  const toUtc = day.isToday ? Math.min(range.toUtc, snapshotAt) : range.toUtc

  const entries = useQuery({
    queryKey: ['analytics', 'entry-exit', site.siteId, range.fromUtc, toUtc, ENTRIES_PAGE_SIZE, page],
    queryFn: ({ signal }) =>
      getEntryExit(
        { siteId: site.siteId, fromUtc: range.fromUtc, toUtc, pageSize: ENTRIES_PAGE_SIZE, pageNumber: page },
        signal,
      ),
    // Keep the current rows on screen while the next page loads.
    placeholderData: keepPreviousData,
    staleTime: day.isToday ? 30_000 : Infinity,
    refetchInterval: fallbackInterval,
  })

  // Entries so far today, to tell the user how many arrived after the snapshot.
  const latest = useQuery({
    queryKey: ['analytics', 'entry-exit', 'latest', site.siteId, range.fromUtc, range.toUtc],
    queryFn: ({ signal }) =>
      getEntryExit({ siteId: site.siteId, fromUtc: range.fromUtc, toUtc: range.toUtc, pageSize: 1, pageNumber: 1 }, signal),
    enabled: day.isToday,
    staleTime: 30_000,
    refetchInterval: fallbackInterval,
  })

  const data = entries.data
  const isCurrent = !entries.isPlaceholderData
  const totalRecords = data?.totalRecords ?? 0
  const totalPages = data ? Math.max(1, data.totalPages || Math.ceil(totalRecords / ENTRIES_PAGE_SIZE)) : 0
  const newEntries =
    day.isToday && latest.data && data && isCurrent ? Math.max(0, latest.data.totalRecords - totalRecords) : 0

  // A page past the end (old link, fewer records) snaps to the last page.
  useEffect(() => {
    if (data && isCurrent && page > totalPages) setPage(totalPages, { replace: true })
  }, [data, isCurrent, page, totalPages, setPage])

  const showLatest = useCallback(() => {
    setSnapshotAt(Date.now())
    setPage(1)
  }, [setPage])

  return {
    site,
    day,
    page,
    pageSize: ENTRIES_PAGE_SIZE,
    totalPages,
    totalRecords,
    records: data?.records ?? [],
    entries,
    /** True while a different page (or a refresh) is loading behind the rows on screen. */
    isSwitching: entries.isPlaceholderData && entries.isFetching,
    newEntries,
    showLatest,
    setPage,
    hrefFor,
  }
}

export type CrowdEntriesData = ReturnType<typeof useCrowdEntries>
