import { io, type Socket } from 'socket.io-client'
import { env } from '@/config/env'

export const SOCKET_EVENTS = {
  alert: 'alert',
  liveOccupancy: 'live_occupancy',
} as const

/**
 * Creates (but does not connect) the Socket.IO client. The server rejects the
 * handshake without a JWT, so it is sent in the handshake `auth` payload —
 * never in the URL.
 */
export function createSocket(token: string): Socket {
  return io(env.apiBaseUrl, {
    path: '/socket.io',
    transports: ['websocket'],
    auth: { token },
    autoConnect: false,
    reconnectionDelayMax: 10_000,
  })
}
