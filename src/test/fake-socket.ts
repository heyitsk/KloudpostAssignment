/**
 * In-memory stand-in for `socket.io-client`, installed for every test in setup.ts.
 * Tests reach the latest socket through `lastSocket()` and push server events with `serverEmit`.
 */
type Listener = (...args: unknown[]) => void

export class FakeSocket {
  connected = false
  active = false
  readonly options: Record<string, unknown>
  private listeners = new Map<string, Set<Listener>>()

  constructor(options: Record<string, unknown>) {
    this.options = options
  }

  on(event: string, listener: Listener) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set())
    this.listeners.get(event)!.add(listener)
    return this
  }

  off(event: string, listener: Listener) {
    this.listeners.get(event)?.delete(listener)
    return this
  }

  connect() {
    this.active = true
    this.connected = true
    this.serverEmit('connect')
    return this
  }

  disconnect() {
    this.active = false
    this.connected = false
    return this
  }

  /** Simulates the server sending `event`. */
  serverEmit(event: string, ...args: unknown[]) {
    for (const listener of [...(this.listeners.get(event) ?? [])]) listener(...args)
  }
}

export const sockets: FakeSocket[] = []

export function lastSocket(): FakeSocket {
  const socket = sockets.at(-1)
  if (!socket) throw new Error('No socket has been created')
  return socket
}

export function io(_url: string, options: Record<string, unknown> = {}) {
  const socket = new FakeSocket(options)
  sockets.push(socket)
  return socket
}
