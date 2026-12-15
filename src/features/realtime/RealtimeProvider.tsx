import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/auth-context'
import { tokenStorage } from '@/features/auth/token-storage'
import { useSite } from '@/features/site/site-context'
import { parseAlert, parseLiveOccupancy, type AlertEvent, type LiveOccupancyEvent } from './events'
import { RealtimeContext, type ConnectionStatus, type RealtimeContextValue } from './realtime-context'
import { createSocket, SOCKET_EVENTS } from './socket'

const MAX_ALERTS = 50
/** Alerts arrive in bursts; refresh entry-driven queries at most this often. */
const INVALIDATE_DEBOUNCE_MS = 5_000

/** Live state belongs to one site; switching sites starts from empty. */
interface SiteFeed {
  siteId: string | null
  alerts: AlertEvent[]
  unreadCount: number
  liveOccupancy: LiveOccupancyEvent | null
}

const emptyFeed = (siteId: string | null): SiteFeed => ({ siteId, alerts: [], unreadCount: 0, liveOccupancy: null })

function describeAlert(alert: AlertEvent): string {
  const action = alert.action === 'exit' ? 'Exit' : alert.action === 'entry' ? 'Entry' : 'Movement'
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
  useEffect(() => {
    siteIdRef.current = siteId
  }, [siteId])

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

  const invalidateTimer = useRef<number | undefined>(undefined)
  const scheduleInvalidate = useCallback(() => {
    if (invalidateTimer.current !== undefined) return
    invalidateTimer.current = window.setTimeout(() => {
      invalidateTimer.current = undefined
      void queryClient.invalidateQueries({ queryKey: ['analytics', 'footfall'] })
      void queryClient.invalidateQueries({ queryKey: ['analytics', 'entry-exit'] })
    }, INVALIDATE_DEBOUNCE_MS)
  }, [queryClient])
  useEffect(() => () => window.clearTimeout(invalidateTimer.current), [])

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
    }

    socket.on(SOCKET_EVENTS.alert, onAlert)
    socket.on(SOCKET_EVENTS.liveOccupancy, onLiveOccupancy)
    return () => {
      socket.off(SOCKET_EVENTS.alert, onAlert)
      socket.off(SOCKET_EVENTS.liveOccupancy, onLiveOccupancy)
    }
  }, [socket, scheduleInvalidate])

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
