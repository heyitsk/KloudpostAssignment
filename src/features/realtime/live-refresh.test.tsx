import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/providers'
import { routes } from '@/app/routes'
import { TOKEN_STORAGE_KEY } from '@/features/auth/token-storage'
import { dayWindow, todayIn } from '@/lib/time'
import { lastSocket } from '@/test/fake-socket'
import { makeTestJwt } from '@/test/jwt'

/**
 * The brief asks for real-time updates over Socket.IO "without relying on repeated API polling".
 * These tests pin that down: socket events drive refreshes, and timers only run while the socket is down.
 */

const TOKYO = 'b0fa4e2a-2159-42e7-b97b-2a9d481158f6'
const SITES = [{ siteId: TOKYO, name: 'Tokyo Station', timezone: 'Asia/Tokyo', country: 'Japan', city: 'Tokyo', zones: [] }]
const H = 3_600_000

type Endpoint = 'footfall' | 'dwell' | 'occupancy' | 'demographics' | 'entry-exit'

function stubApi() {
  const calls: { endpoint: Endpoint; today: boolean }[] = []
  const todayStart = dayWindow(todayIn('Asia/Tokyo'), 'Asia/Tokyo').fromUtc
  const hours = (from: number, make: object) =>
    Array.from({ length: 24 }, (_, i) => ({ utc: from + i * H, local: '', ...make }))

  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const json = (data: unknown) =>
        new Response(JSON.stringify(data), { status: 200, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/api/sites')) return json(SITES)
      const body = init?.body ? JSON.parse(String(init.body)) : {}
      const endpoint = url.split('/').at(-1) as Endpoint
      calls.push({ endpoint, today: body.fromUtc === todayStart })
      if (endpoint === 'footfall') return json({ ...body, footfall: 1200 })
      if (endpoint === 'dwell') return json({ ...body, avgDwellMinutes: 8.5, dwellRecords: 10 })
      if (endpoint === 'occupancy') return json({ timezone: 'Asia/Tokyo', buckets: hours(body.fromUtc, { avg: 100 }) })
      if (endpoint === 'demographics')
        return json({ timezone: 'Asia/Tokyo', buckets: hours(body.fromUtc, { male: 55, female: 45 }) })
      return json({})
    }),
  )

  const count = (endpoint: Endpoint, today: boolean) =>
    calls.filter((c) => c.endpoint === endpoint && c.today === today).length
  return { calls, count }
}

async function renderOverview() {
  localStorage.setItem(TOKEN_STORAGE_KEY, makeTestJwt())
  const router = createMemoryRouter(routes, { initialEntries: ['/dashboard'] })
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  await screen.findByText('1,200')
  await screen.findByText('55%')
}

const liveOccupancy = (ts: number, male = 50, female = 50) => ({
  ts,
  siteId: TOKYO,
  siteOccupancy: male + female,
  zoneId: 'z',
  zoneOccupancy: 10,
  genderCount: { male, female },
})

afterEach(() => {
  vi.useRealTimers()
})

describe('socket-driven refresh', () => {
  it("refreshes today's footfall, dwell and entries after alerts, never past days", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const { count } = stubApi()
    await renderOverview()
    const before = { footfall: count('footfall', true), dwell: count('dwell', true), prev: count('footfall', false) }

    act(() => lastSocket().serverEmit('alert', { ts: Date.now(), eventId: 'a1', direction: 'exit', siteId: TOKYO }))
    await act(() => vi.advanceTimersByTimeAsync(5_000))

    await waitFor(() => expect(count('footfall', true)).toBe(before.footfall + 1))
    expect(count('dwell', true)).toBe(before.dwell + 1)
    expect(count('footfall', false)).toBe(before.prev)
    expect(count('occupancy', true)).toBe(1)
  })

  it('refetches hourly charts when a live reading starts a new hour', async () => {
    const { count } = stubApi()
    await renderOverview()
    const t0 = Date.now()

    act(() => lastSocket().serverEmit('live_occupancy', liveOccupancy(t0)))
    act(() => lastSocket().serverEmit('live_occupancy', liveOccupancy(t0 + 1_000)))
    expect(count('occupancy', true)).toBe(1)

    act(() => lastSocket().serverEmit('live_occupancy', liveOccupancy(t0 + H)))
    await waitFor(() => expect(count('occupancy', true)).toBe(2))
    await waitFor(() => expect(count('demographics', true)).toBe(2))
    // Yesterday's occupancy (for the comparison) is final and is not refetched.
    expect(count('occupancy', false)).toBe(1)
  })

  it('does not poll while the socket is connected, and falls back to polling when it drops', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const { calls, count } = stubApi()
    await renderOverview()
    await act(() => vi.advanceTimersByTimeAsync(1_000))
    const settled = calls.length

    await act(() => vi.advanceTimersByTimeAsync(15 * 60_000))
    expect(calls.length).toBe(settled)

    const footfallBefore = count('footfall', true)
    act(() => lastSocket().serverEmit('disconnect'))
    await act(() => vi.advanceTimersByTimeAsync(61_000))
    await waitFor(() => expect(count('footfall', true)).toBeGreaterThan(footfallBefore))
  })

  it('moves the demographics split with live gender readings', async () => {
    stubApi()
    await renderOverview()

    // Every hourly bucket is 55/45; a live 30/70 reading replaces the current hour.
    act(() => lastSocket().serverEmit('live_occupancy', liveOccupancy(Date.now(), 30, 70)))
    await waitFor(() => expect(screen.queryByText('55%')).not.toBeInTheDocument())
  })
})

describe('alert types', () => {
  it('labels venue and zone movements differently', async () => {
    stubApi()
    await renderOverview()
    act(() => {
      for (const direction of ['entry', 'exit', 'zone-entry', 'zone-exit']) {
        lastSocket().serverEmit('alert', { ts: Date.now(), eventId: direction, direction, siteId: TOKYO, zoneName: 'Gate' })
      }
    })
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Alerts, 4 unread' }))
    for (const label of ['Entry', 'Exit', 'Zone entry', 'Zone exit']) {
      expect(await screen.findByText(label, { selector: 'span.font-medium' })).toBeInTheDocument()
    }
  })
})
