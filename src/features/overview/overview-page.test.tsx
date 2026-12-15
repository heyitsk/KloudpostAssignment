import { act, render, screen, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/providers'
import { routes } from '@/app/routes'
import { TOKEN_STORAGE_KEY } from '@/features/auth/token-storage'
import { dayWindow, todayIn } from '@/lib/time'
import { lastSocket } from '@/test/fake-socket'
import { makeTestJwt } from '@/test/jwt'

const TOKYO = 'b0fa4e2a-2159-42e7-b97b-2a9d481158f6'
const SITES = [{ siteId: TOKYO, name: 'Tokyo Station', timezone: 'Asia/Tokyo', country: 'Japan', city: 'Tokyo', zones: [] }]
const H = 3_600_000

function stubApi() {
  const today = dayWindow(todayIn('Asia/Tokyo'), 'Asia/Tokyo')
  const hours = (from: number, make: (utc: number) => object) =>
    Array.from({ length: 24 }, (_, i) => ({ utc: from + i * H, local: '', ...make(from + i * H) }))

  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(String(init.body)) : {}
    const isToday = body.fromUtc >= today.fromUtc
    const json = (data: unknown) =>
      new Response(JSON.stringify(data), { status: 200, headers: { 'Content-Type': 'application/json' } })

    if (url.endsWith('/api/sites')) return json(SITES)
    if (url.endsWith('/footfall')) return json({ ...body, footfall: isToday ? 1200 : 1000 })
    if (url.endsWith('/dwell')) return json({ ...body, avgDwellMinutes: isToday ? 8.5 : 10, dwellRecords: 10 })
    if (url.endsWith('/occupancy')) return json({ timezone: 'Asia/Tokyo', buckets: hours(body.fromUtc, () => ({ avg: isToday ? 110 : 100 })) })
    if (url.endsWith('/demographics')) return json({ timezone: 'Asia/Tokyo', buckets: hours(body.fromUtc, () => ({ male: 55, female: 45 })) })
    return json({})
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function renderOverview() {
  localStorage.setItem(TOKEN_STORAGE_KEY, makeTestJwt())
  const router = createMemoryRouter(routes, { initialEntries: ['/dashboard'] })
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
}

describe('overview dashboard', () => {
  it('fills each card from its API, comparing with yesterday', async () => {
    const fetchMock = stubApi()
    renderOverview()

    const footfall = await screen.findByRole('region', { name: 'Today’s Footfall' })
    expect(await within(footfall).findByText('1,200')).toBeInTheDocument()
    expect(within(footfall).getByText('20% More than yesterday')).toBeInTheDocument()

    const dwell = screen.getByRole('region', { name: 'Avg Dwell Time' })
    expect(await within(dwell).findByText('08min 30sec')).toBeInTheDocument()
    expect(within(dwell).getByText('15% Less than yesterday')).toBeInTheDocument()

    const live = screen.getByRole('region', { name: 'Live Occupancy' })
    expect(await within(live).findByText('110')).toBeInTheDocument()
    expect(within(live).getByText('10% More than yesterday')).toBeInTheDocument()

    expect(await screen.findByText('55%')).toBeInTheDocument()
    expect(screen.getByText('45%')).toBeInTheDocument()

    // Every analytics call sends numeric epoch-ms bounds for the selected site.
    const analyticsBodies = fetchMock.mock.calls
      .filter(([url]) => String(url).includes('/api/analytics/'))
      .map(([, init]) => JSON.parse(String(init?.body)))
    expect(analyticsBodies.length).toBeGreaterThanOrEqual(7)
    for (const body of analyticsBodies) {
      expect(body.siteId).toBe(TOKYO)
      expect(typeof body.fromUtc).toBe('number')
      expect(typeof body.toUtc).toBe('number')
    }
  })

  it('updates Live Occupancy from the socket', async () => {
    stubApi()
    renderOverview()
    const live = await screen.findByRole('region', { name: 'Live Occupancy' })
    await within(live).findByText('110')

    act(() =>
      lastSocket().serverEmit('live_occupancy', {
        ts: Date.now(),
        siteId: TOKYO,
        siteOccupancy: 143,
        zoneId: 'z',
        zoneOccupancy: 40,
        genderCount: { male: 80, female: 63 },
      }),
    )
    expect(await within(live).findByText('143')).toBeInTheDocument()

    // Events for other sites are ignored.
    act(() => lastSocket().serverEmit('live_occupancy', { ts: Date.now(), siteId: 'other', siteOccupancy: 5 }))
    expect(within(live).getByText('143')).toBeInTheDocument()
  })
})
