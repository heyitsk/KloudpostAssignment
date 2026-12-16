import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { Site } from '@/lib/api/sites'
import { todayIn, type IsoDate } from '@/lib/time'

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

/**
 * The day being viewed, in the site's timezone. Kept in `?date=` so it survives reloads and can be shared.
 * `resetParams` are search params cleared whenever the day changes (e.g. `page`).
 */
export function useSelectedDay(site: Site | null, now: number, resetParams: readonly string[] = []): SelectedDay {
  const [params, setParams] = useSearchParams()
  const timeZone = site?.timezone ?? 'UTC'
  const today = todayIn(timeZone, now)
  const requested = params.get('date')
  const date = requested && ISO_DATE.test(requested) && requested <= today ? requested : today
  const resetKey = resetParams.join(',')

  const setDate = useCallback(
    (next: IsoDate | null) =>
      setParams(
        (current) => {
          const updated = new URLSearchParams(current)
          if (!next || next === todayIn(timeZone)) updated.delete('date')
          else updated.set('date', next)
          for (const key of resetKey ? resetKey.split(',') : []) updated.delete(key)
          return updated
        },
        { replace: true },
      ),
    [setParams, timeZone, resetKey],
  )

  return { date, today, isToday: date === today, setDate }
}
