import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/providers'
import { routes } from '@/app/routes'
import { TOKEN_STORAGE_KEY } from '@/features/auth/token-storage'
import { lastSocket, sockets } from '@/test/fake-socket'
import { makeTestJwt } from '@/test/jwt'

const TOKYO = 'b0fa4e2a-2159-42e7-b97b-2a9d481158f6'
const DUBAI = '8bd0d580-fdac-44a4-a6e4-367253099c4e'

const SITES = [
  { siteId: DUBAI, name: 'Dubai Mall', timezone: 'Asia/Dubai', country: 'UAE', city: 'Dubai', zones: [] },
  { siteId: TOKYO, name: 'Tokyo Station', timezone: 'Asia/Tokyo', country: 'Japan', city: 'Tokyo', zones: [] },
]

const alertFor = (siteId: string, overrides: object = {}) => ({
  ts: Date.now(),
  eventId: crypto.randomUUID(),
  direction: 'entry',
  personName: 'Joy O’Hara',
  severity: 'low',
  zoneName: 'Tokyo Station LOW Zone',
  zoneId: 'zone-1',
  siteId,
  ...overrides,
})

async function renderSignedIn() {
  const token = makeTestJwt({ name: 'Test User' })
  localStorage.setItem(TOKEN_STORAGE_KEY, token)
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      new Response(JSON.stringify(url.endsWith('/api/sites') ? SITES : {}), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    ),
  )
  const router = createMemoryRouter(routes, { initialEntries: ['/dashboard'] })
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  // Defaults to the Figma reference site once sites load.
  await screen.findByRole('button', { name: /site: tokyo station/i })
  return { token, router }
}

describe('realtime', () => {
  it('connects with the JWT in the handshake auth, not the URL', async () => {
    const { token } = await renderSignedIn()
    const socket = lastSocket()
    expect(socket.connected).toBe(true)
    expect(socket.options.auth).toEqual({ token })
    expect(JSON.stringify(socket.options.query ?? {})).not.toContain(token)
  })

  it('shows alerts for the selected site only', async () => {
    const user = userEvent.setup()
    await renderSignedIn()

    act(() => {
      lastSocket().serverEmit('alert', alertFor(DUBAI))
      lastSocket().serverEmit('alert', alertFor(TOKYO))
    })
    const bell = await screen.findByRole('button', { name: 'Alerts, 1 unread' })

    await user.click(bell)
    expect(await screen.findByText(/Tokyo Station LOW Zone/)).toBeInTheDocument()
    expect(screen.queryAllByRole('listitem')).toHaveLength(1)

    // Opening the list marks everything read.
    await user.keyboard('{Escape}')
    expect(await screen.findByRole('button', { name: 'Alerts' })).toBeInTheDocument()
  })

  it('raises a toast for high-severity alerts', async () => {
    await renderSignedIn()
    act(() => lastSocket().serverEmit('alert', alertFor(TOKYO, { severity: 'high', zoneName: 'Tokyo Station HIGH Zone' })))
    expect(await screen.findByText('Entry detected in Tokyo Station HIGH Zone')).toBeInTheDocument()
  })

  it('disconnects when the user logs out', async () => {
    const user = userEvent.setup()
    const { router } = await renderSignedIn()
    const socket = lastSocket()
    const created = sockets.length

    await user.click(screen.getAllByRole('button', { name: /logout/i })[0])

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
    expect(socket.connected).toBe(false)
    expect(sockets).toHaveLength(created)
  })
})
