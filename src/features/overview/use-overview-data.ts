import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useNow, useSelectedDay } from '@/features/day/use-selected-day'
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
  const query: AnalyticsQuery | null = useMemo(() => {
    if (!site) return null
    const range = dayWindow(date, site.timezone)
    return { siteId: site.siteId, fromUtc: range.fromUtc, toUtc: Math.min(range.toUtc, cutoffUtc ?? Infinity) }
  }, [site, date, cutoffUtc])

  return useQuery({
    queryKey: ['analytics', endpoint, query?.siteId, query?.fromUtc, query?.toUtc],
    queryFn: ({ signal }) => FETCHERS[endpoint](query!, signal) as Promise<FetcherResult<E>>,
    enabled: !!query,
    // Past days never change; today's hourly buckets fill in as the day goes on.
    staleTime: isToday ? 60_000 : Infinity,
    refetchInterval: isToday && (endpoint === 'occupancy' || endpoint === 'demographics') ? 5 * 60_000 : false,
  })
}

export function useOverviewData() {
  const { site } = useSite()
  const now = useNow()
  const day = useSelectedDay(site, now)
  const previous = addDays(day.date, -1)
  // Today is only partly over, so compare it with yesterday up to the same time of day.
  const sameTimeYesterday = day.isToday ? Math.floor((now - DAY_MS) / CUTOFF_STEP_MS) * CUTOFF_STEP_MS : undefined

  return {
    site,
    now,
    day,
    footfall: useDayAnalytics('footfall', site, day.date, day.isToday),
    footfallPrev: useDayAnalytics('footfall', site, previous, false, sameTimeYesterday),
    dwell: useDayAnalytics('dwell', site, day.date, day.isToday),
    dwellPrev: useDayAnalytics('dwell', site, previous, false, sameTimeYesterday),
    occupancy: useDayAnalytics('occupancy', site, day.date, day.isToday),
    occupancyPrev: useDayAnalytics('occupancy', site, previous, false),
    demographics: useDayAnalytics('demographics', site, day.date, day.isToday),
  }
}

export type OverviewData = ReturnType<typeof useOverviewData>
