import { createContext, useContext, useEffect, useRef } from 'react'
import type { Socket } from 'socket.io-client'
import type { AlertEvent, LiveOccupancyEvent } from './events'

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'offline'

export interface RealtimeContextValue {
  socket: Socket | null
  status: ConnectionStatus
  /** Newest first, capped. Only alerts for the selected site. */
  alerts: AlertEvent[]
  unreadCount: number
  markAlertsRead: () => void
  clearAlerts: () => void
  /** Latest `live_occupancy` event for the selected site, if any arrived. */
  liveOccupancy: LiveOccupancyEvent | null
}

export const RealtimeContext = createContext<RealtimeContextValue | null>(null)

export function useRealtime(): RealtimeContextValue {
  const context = useContext(RealtimeContext)
  if (!context) throw new Error('useRealtime must be used within <RealtimeProvider>')
  return context
}

/** Subscribes to a Socket.IO event for the component's lifetime. The latest `handler` is always used. */
export function useSocketEvent<T = unknown>(event: string, handler: (payload: T) => void) {
  const { socket } = useRealtime()
  const handlerRef = useRef(handler)
  useEffect(() => {
    handlerRef.current = handler
  })

  useEffect(() => {
    if (!socket) return
    const listener = (payload: T) => handlerRef.current(payload)
    socket.on(event, listener)
    return () => {
      socket.off(event, listener)
    }
  }, [socket, event])
}
