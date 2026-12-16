import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useNow, useSelectedDay } from '@/features/day/use-selected-day'
import { useRealtime } from '@/features/realtime/realtime-context'
import { useSite } from '@/features/site/site-context'
import {
  getDemographics,
  getDwell,
  getFootfall,
  getOccupancy,
  type AnalyticsQuery,
} from '@/lib/api/analytics'
import type { Site } from '@/lib/api/sites'
import { addDays, DAY_MS, dayWindow, type IsoDate } from '@/lib/time'

/** Comparison cut-offs move in 5-minute steps so the query key (and refetch) doesn't change every tick. */
const CUTOFF_STEP_MS = 5 * 60_000

type Endpoint = 'footfall' | 'dwell' | 'occupancy' | 'demographics'

/** Refresh intervals used only while the socket is disconnected. */
const FALLBACK_REFRESH_MS: Record<Endpoint, number> = {
  footfall: 60_000,
  dwell: 60_000,
  occupancy: 5 * 60_000,
  demographics: 5 * 60_000,
}

const FETCHERS = {
  footfall: getFootfall,
  dwell: getDwell,
  occupancy: getOccupancy,
  demographics: getDemographics,
} as const

type FetcherResult<E extends Endpoint> = Awaited<ReturnType<(typeof FETCHERS)[E]>>

/**
 * One analytics query for one site-local day. Query keys start with
 * `['analytics', endpoint]`, which the realtime layer invalidates when alerts arrive.
 */
function useDayAnalytics<E extends Endpoint>(
  endpoint: E,
  site: Site | null,
  date: IsoDate,
  isToday: boolean,
  /** Ends the window early (e.g. "yesterday up to this time of day"). */
  cutoffUtc?: number,
) {
  const live = useRealtime().status === 'connected'
  const query: AnalyticsQuery | null = useMemo(() => {
    if (!site) return null
    const range = dayWindow(date, site.timezone)
    return { siteId: site.siteId, fromUtc: range.fromUtc, toUtc: Math.min(range.toUtc, cutoffUtc ?? Infinity) }
  }, [site, date, cutoffUtc])

  return useQuery({
    queryKey: ['analytics', endpoint, query?.siteId, query?.fromUtc, query?.toUtc],
    queryFn: ({ signal }) => FETCHERS[endpoint](query!, signal) as Promise<FetcherResult<E>>,
    enabled: !!query,
    // Past days never change. Today's queries are refreshed by socket events (see RealtimeProvider);
    // only while the socket is down do they fall back to an interval.
    staleTime: isToday ? 60_000 : Infinity,
    refetchInterval: isToday && !live ? FALLBACK_REFRESH_MS[endpoint] : false,
  })
}

export function useOverviewData() {
  const { site } = useSite()
  const now = useNow()
  const day = useSelectedDay(site, now)
  const previous = addDays(day.date, -1)
  const footfall = useDayAnalytics('footfall', site, day.date, day.isToday)
  const dwell = useDayAnalytics('dwell', site, day.date, day.isToday)
  // Today is only partly over, so compare it with yesterday up to the same time of day. The cut-off
  // follows when today's figure was fetched (not the clock), so it only moves when socket events
  // refresh today's data and never triggers requests on its own.
  const sameTimeYesterday = (fetchedAt: number) =>
    day.isToday ? Math.floor(((fetchedAt || now) - DAY_MS) / CUTOFF_STEP_MS) * CUTOFF_STEP_MS : undefined

  return {
    site,
    now,
    day,
    footfall,
    footfallPrev: useDayAnalytics('footfall', site, previous, false, sameTimeYesterday(footfall.dataUpdatedAt)),
    dwell,
    dwellPrev: useDayAnalytics('dwell', site, previous, false, sameTimeYesterday(dwell.dataUpdatedAt)),
    occupancy: useDayAnalytics('occupancy', site, day.date, day.isToday),
    occupancyPrev: useDayAnalytics('occupancy', site, previous, false),
    demographics: useDayAnalytics('demographics', site, day.date, day.isToday),
  }
}

export type OverviewData = ReturnType<typeof useOverviewData>
