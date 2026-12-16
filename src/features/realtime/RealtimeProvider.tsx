import { useQueryClient, type Query } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/auth-context'
import { tokenStorage } from '@/features/auth/token-storage'
import { useSite } from '@/features/site/site-context'
import { dayWindow, timeZoneOffsetMs, todayIn } from '@/lib/time'
import { ALERT_ACTION_LABEL, parseAlert, parseLiveOccupancy, type AlertEvent, type LiveOccupancyEvent } from './events'
import { RealtimeContext, type ConnectionStatus, type RealtimeContextValue } from './realtime-context'
import { createSocket, SOCKET_EVENTS } from './socket'

const MAX_ALERTS = 50
/** Alerts arrive in bursts; refresh entry-driven queries at most this often. */
const INVALIDATE_DEBOUNCE_MS = 5_000
const HOUR_MS = 3_600_000

/** Index of the site-local hour containing `at` (changes when a new hourly bucket starts). */
const localHour = (at: number, timeZone: string) => Math.floor((at + timeZoneOffsetMs(at, timeZone)) / HOUR_MS)

/**
 * Analytics query keys are `['analytics', endpoint, …, fromUtc, …]`; the first number is the window start.
 * Only windows starting at today's site-local midnight can change, so only those are refreshed.
 */
function isTodayQuery(query: Query, todayStart: number): boolean {
  return query.queryKey.find((part) => typeof part === 'number') === todayStart
}

/** Live state belongs to one site; switching sites starts from empty. */
interface SiteFeed {
  siteId: string | null
  alerts: AlertEvent[]
  unreadCount: number
  liveOccupancy: LiveOccupancyEvent | null
}

const emptyFeed = (siteId: string | null): SiteFeed => ({ siteId, alerts: [], unreadCount: 0, liveOccupancy: null })

function describeAlert(alert: AlertEvent): string {
  const action = alert.action ? ALERT_ACTION_LABEL[alert.action] : 'Movement'
  return `${action} detected${alert.zoneName ? ` in ${alert.zoneName}` : ''}`
}

/**
 * Owns the single Socket.IO connection. It connects while a user is signed in and
 * disconnects on logout or session expiry, so a stale token is never reused.
 */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const { site } = useSite()
  const siteId = site?.siteId ?? null
  const queryClient = useQueryClient()

  // One socket per signed-in user. Creating it does not connect (autoConnect: false).
  const socket = useMemo(() => {
    const token = user ? tokenStorage.get() : null
    return token ? createSocket(token) : null
  }, [user])

  const [connection, setConnection] = useState<{ socket: typeof socket; status: ConnectionStatus }>({
    socket: null,
    status: 'connecting',
  })
  const status: ConnectionStatus = connection.socket === socket ? connection.status : 'connecting'

  const [feed, setFeed] = useState<SiteFeed>(() => emptyFeed(siteId))
  const current = feed.siteId === siteId ? feed : emptyFeed(siteId)

  const siteIdRef = useRef(siteId)
  const timeZoneRef = useRef(site?.timezone ?? 'UTC')
  useEffect(() => {
    siteIdRef.current = siteId
    timeZoneRef.current = site?.timezone ?? 'UTC'
  }, [siteId, site?.timezone])

  // Connection lifecycle.
  useEffect(() => {
    if (!socket) return
    const report = (next: ConnectionStatus) => setConnection({ socket, status: next })
    const onConnect = () => report('connected')
    // `active` is false once the client has given up, e.g. the server rejected the token.
    const onDown = () => report(socket.active ? 'reconnecting' : 'offline')

    socket.on('connect', onConnect)
    socket.on('disconnect', onDown)
    socket.on('connect_error', onDown)
    socket.connect()
    return () => {
      socket.off('connect', onConnect)
      socket.off('disconnect', onDown)
      socket.off('connect_error', onDown)
      socket.disconnect()
    }
  }, [socket])

  /*
   * Data refresh is driven by socket events, not timers (the brief rules out repeated polling;
   * use-overview-data / use-crowd-entries only fall back to intervals while the socket is down).
   */
  const refreshToday = useCallback(
    (endpoints: string[]) => {
      const timeZone = timeZoneRef.current
      const todayStart = dayWindow(todayIn(timeZone), timeZone).fromUtc
      for (const endpoint of endpoints) {
        void queryClient.invalidateQueries({
          queryKey: ['analytics', endpoint],
          predicate: (query) => isTodayQuery(query, todayStart),
        })
      }
    },
    [queryClient],
  )

  // Entries and exits change footfall, dwell and the entries table.
  const invalidateTimer = useRef<number | undefined>(undefined)
  const scheduleInvalidate = useCallback(() => {
    if (invalidateTimer.current !== undefined) return
    invalidateTimer.current = window.setTimeout(() => {
      invalidateTimer.current = undefined
      refreshToday(['footfall', 'dwell', 'entry-exit'])
    }, INVALIDATE_DEBOUNCE_MS)
  }, [refreshToday])
  useEffect(() => () => window.clearTimeout(invalidateTimer.current), [])

  // Within the hour the charts follow the live reading; when a new site-local hour starts, the
  // finished hourly buckets are fetched once.
  const lastLiveHour = useRef<number | null>(null)
  const onLiveHour = useCallback(
    (at: number) => {
      const hour = localHour(at, timeZoneRef.current)
      if (lastLiveHour.current !== null && hour > lastLiveHour.current) refreshToday(['occupancy', 'demographics'])
      lastLiveHour.current = hour
    },
    [refreshToday],
  )
  useEffect(() => {
    lastLiveHour.current = null
  }, [siteId])

  // Event handlers.
  useEffect(() => {
    if (!socket) return
    const forSelectedSite = (eventSiteId: string | null) =>
      !eventSiteId || !siteIdRef.current || eventSiteId === siteIdRef.current
    const update = (fn: (feed: SiteFeed) => SiteFeed) =>
      setFeed((prev) => fn(prev.siteId === siteIdRef.current ? prev : emptyFeed(siteIdRef.current)))

    const onAlert = (payload: unknown) => {
      const alert = parseAlert(payload)
      if (!alert || !forSelectedSite(alert.siteId)) return
      update((f) => ({
        ...f,
        alerts: [alert, ...f.alerts].slice(0, MAX_ALERTS),
        unreadCount: Math.min(f.unreadCount + 1, MAX_ALERTS),
      }))
      if (alert.severity === 'high') {
        toast.warning(describeAlert(alert), { description: 'High-security zone', id: `alert-${alert.id}` })
      }
      scheduleInvalidate()
    }

    const onLiveOccupancy = (payload: unknown) => {
      const event = parseLiveOccupancy(payload)
      if (!event || !forSelectedSite(event.siteId)) return
      update((f) => ({ ...f, liveOccupancy: event }))
      onLiveHour(event.at)
    }

    socket.on(SOCKET_EVENTS.alert, onAlert)
    socket.on(SOCKET_EVENTS.liveOccupancy, onLiveOccupancy)
    return () => {
      socket.off(SOCKET_EVENTS.alert, onAlert)
      socket.off(SOCKET_EVENTS.liveOccupancy, onLiveOccupancy)
    }
  }, [socket, scheduleInvalidate, onLiveHour])

  const markAlertsRead = useCallback(() => setFeed((f) => ({ ...f, unreadCount: 0 })), [])
  const clearAlerts = useCallback(() => setFeed((f) => ({ ...f, alerts: [], unreadCount: 0 })), [])

  const value = useMemo<RealtimeContextValue>(
    () => ({
      socket,
      status,
      alerts: current.alerts,
      unreadCount: current.unreadCount,
      liveOccupancy: current.liveOccupancy,
      markAlertsRead,
      clearAlerts,
    }),
    [socket, status, current.alerts, current.unreadCount, current.liveOccupancy, markAlertsRead, clearAlerts],
  )

  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>
}
