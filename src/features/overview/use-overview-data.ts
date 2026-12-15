import { useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useSite } from '@/features/site/site-context'
import {
  getDemographics,
  getDwell,
  getFootfall,
  getOccupancy,
  type AnalyticsQuery,
} from '@/lib/api/analytics'
import type { Site } from '@/lib/api/sites'
import { addDays, DAY_MS, dayWindow, todayIn, type IsoDate } from '@/lib/time'

/** Comparison cut-offs move in 5-minute steps so the query key (and refetch) doesn't change every tick. */
const CUTOFF_STEP_MS = 5 * 60_000

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** Current time, re-read every `intervalMs` so "now"-dependent UI (the LIVE marker) keeps moving. */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(timer)
  }, [intervalMs])
  return now
}

export interface SelectedDay {
  date: IsoDate
  today: IsoDate
  isToday: boolean
  setDate: (date: IsoDate | null) => void
}

/** The day being viewed, in the site's timezone. Kept in `?date=` so it survives reloads and can be shared. */
export function useSelectedDay(site: Site | null, now: number): SelectedDay {
  const [params, setParams] = useSearchParams()
  const timeZone = site?.timezone ?? 'UTC'
  const today = todayIn(timeZone, now)
  const requested = params.get('date')
  const date = requested && ISO_DATE.test(requested) && requested <= today ? requested : today

  const setDate = useCallback(
    (next: IsoDate | null) =>
      setParams(
        (current) => {
          const updated = new URLSearchParams(current)
          if (!next || next === todayIn(timeZone)) updated.delete('date')
          else updated.set('date', next)
          return updated
        },
        { replace: true },
      ),
    [setParams, timeZone],
  )

  return { date, today, isToday: date === today, setDate }
}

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
