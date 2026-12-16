import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/providers'
import { routes } from '@/app/routes'
import { TOKEN_STORAGE_KEY } from '@/features/auth/token-storage'
import { addDays, dayWindow, todayIn } from '@/lib/time'
import { makeTestJwt } from '@/test/jwt'

const TOKYO = 'b0fa4e2a-2159-42e7-b97b-2a9d481158f6'
const SITES = [{ siteId: TOKYO, name: 'Tokyo Station', timezone: 'Asia/Tokyo', country: 'Japan', city: 'Tokyo', zones: [] }]
const MIN = 60_000

interface EntryBody {
  siteId: string
  fromUtc: number
  toUtc: number
  pageSize: number
  pageNumber: number
}

/** `count` sessions, newest first, 1 minute apart, starting 11:05 site time on `date`. */
function makeRecords(date: string, count: number) {
  const elevenOhFive = dayWindow(date, 'Asia/Tokyo').fromUtc + (11 * 60 + 5) * MIN
  return Array.from({ length: count }, (_, i) => {
    const entryUtc = elevenOhFive - i * MIN
    const closed = i >= 3
    return {
      personId: `p${i}`,
      personName: i === 0 ? 'Alice Johnson' : `Person ${i}`,
      gender: i % 2 ? 'male' : 'female',
      zoneId: 'z',
      zoneName: 'Zone',
      severity: 'low',
      entryUtc,
      entryLocal: '',
      exitUtc: closed ? entryUtc + 20 * MIN : null,
      exitLocal: closed ? '' : null,
      dwellMinutes: closed ? 20 : null,
    }
  })
}

function stubApi({ records, liveTotal, fail = false }: { records: ReturnType<typeof makeRecords>; liveTotal?: number; fail?: boolean }) {
  const bodies: EntryBody[] = []
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const json = (data: unknown, status = 200) =>
      new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })
    if (url.endsWith('/api/sites')) return json(SITES)
    if (url.endsWith('/entry-exit')) {
      const body = JSON.parse(String(init?.body)) as EntryBody
      bodies.push(body)
      if (fail) return json({ error: 'boom' }, 500)
      // The "latest" count query asks for one row across the whole day.
      const totalRecords = body.pageSize === 1 && liveTotal !== undefined ? liveTotal : records.length
      const start = (body.pageNumber - 1) * body.pageSize
      return json({
        siteId: body.siteId,
        fromUtc: body.fromUtc,
        toUtc: body.toUtc,
        pageSize: body.pageSize,
        pageNumber: body.pageNumber,
        totalRecords,
        totalPages: Math.ceil(totalRecords / body.pageSize) || 1,
        records: records.slice(start, start + body.pageSize),
      })
    }
    return json({})
  })
  vi.stubGlobal('fetch', fetchMock)
  return { bodies, pageBodies: () => bodies.filter((b) => b.pageSize !== 1) }
}

function renderEntries(path = '/entries') {
  localStorage.setItem(TOKEN_STORAGE_KEY, makeTestJwt())
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return router
}

const rows = () => within(screen.getAllByRole('rowgroup')[1]).getAllByRole('row')

describe('crowd entries page', () => {
  it('shows one page of formatted entries and pages through them', async () => {
    const today = todayIn('Asia/Tokyo')
    const { pageBodies } = stubApi({ records: makeRecords(today, 25) })
    const router = renderEntries()

    const alice = await screen.findByRole('row', { name: /Alice Johnson/ })
    expect(within(alice).getAllByRole('cell').map((c) => c.textContent)).toEqual([
      'AJAlice Johnson',
      // Full word for desktop and screen readers, plus the compact "F" shown on phones.
      'FemaleF',
      '11:05 AM',
      'Inside',
      '--',
    ])
    expect(rows()).toHaveLength(10)
    expect(screen.getAllByText('Inside')).toHaveLength(3)
    // A closed session shows its exit and dwell.
    const closed = screen.getByRole('row', { name: /Person 3\b/ })
    expect(within(closed).getAllByRole('cell').map((c) => c.textContent).slice(1)).toEqual([
      'MaleM',
      '11:02 AM',
      '11:22 AM',
      '00:20',
    ])
    expect(screen.getByText('1–10 of 25')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByLabelText('Go to previous page')).toHaveAttribute('aria-disabled', 'true')

    // Requests: numeric bounds, 1-based paging, and today's window frozen at load time.
    const first = pageBodies()[0]
    expect(first).toMatchObject({ siteId: TOKYO, pageSize: 10, pageNumber: 1 })
    expect(first.fromUtc).toBe(dayWindow(today, 'Asia/Tokyo').fromUtc)
    expect(first.toUtc).toBeLessThanOrEqual(Date.now())

    const user = userEvent.setup()
    await user.click(screen.getByRole('link', { name: 'Page 2' }))
    expect(await screen.findByRole('row', { name: /Person 10\b/ })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?page=2')
    expect(pageBodies().at(-1)).toMatchObject({ pageNumber: 2, toUtc: first.toUtc })

    await user.click(screen.getByRole('link', { name: 'Go to next page' }))
    await screen.findByText('21–25 of 25')
    expect(rows()).toHaveLength(5)
    expect(screen.getByLabelText('Go to next page')).toHaveAttribute('aria-disabled', 'true')
  })

  it('offers newer entries without shifting the page being read', async () => {
    const today = todayIn('Asia/Tokyo')
    const { pageBodies } = stubApi({ records: makeRecords(today, 25), liveTotal: 28 })
    const router = renderEntries('/entries?page=2')

    const button = await screen.findByRole('button', { name: '3 new entries' })
    const before = pageBodies().at(-1)!
    expect(before.pageNumber).toBe(2)

    await userEvent.setup().click(button)
    await waitFor(() => expect(router.state.location.search).toBe(''))
    await waitFor(() => expect(pageBodies().at(-1)!.pageNumber).toBe(1))
    expect(pageBodies().at(-1)!.toUtc).toBeGreaterThanOrEqual(before.toUtc)
  })

  it('jumps to a page from the ellipsis and clamps pages past the end', async () => {
    const yesterday = addDays(todayIn('Asia/Tokyo'), -1)
    const { bodies } = stubApi({ records: makeRecords(yesterday, 95) })
    const router = renderEntries(`/entries?date=${yesterday}&page=99`)

    // Page 99 doesn't exist; the view snaps to the last page (10).
    await waitFor(() => expect(router.state.location.search).toBe(`?date=${yesterday}&page=10`))
    expect(await screen.findByText('91–95 of 95')).toBeInTheDocument()
    // Past days use the whole day and never ask for a live count.
    expect(bodies.every((b) => b.toUtc === dayWindow(yesterday, 'Asia/Tokyo').toUtc)).toBe(true)
    expect(bodies.some((b) => b.pageSize === 1)).toBe(false)

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Jump to page' }))
    await user.type(screen.getByLabelText(/Go to page/), '4')
    await user.click(screen.getByRole('button', { name: 'Go' }))
    await screen.findByText('31–40 of 95')
    expect(router.state.location.search).toBe(`?date=${yesterday}&page=4`)
  })

  it('only marks open sessions as "Inside" today; past days show no exit recorded', async () => {
    const yesterday = addDays(todayIn('Asia/Tokyo'), -1)
    stubApi({ records: makeRecords(yesterday, 5) })
    renderEntries(`/entries?date=${yesterday}`)

    const alice = await screen.findByRole('row', { name: /Alice Johnson/ })
    expect(within(alice).getAllByRole('cell')[3]).toHaveTextContent('--No exit recorded')
    expect(screen.queryByText('Inside')).not.toBeInTheDocument()
  })

  it('shows empty and error states', async () => {
    stubApi({ records: [] })
    renderEntries()
    expect(await screen.findByText('No entries recorded yet today.')).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Crowd entries pages' })).not.toBeInTheDocument()
    screen.getByRole('table').remove()

    stubApi({ records: [], fail: true })
    renderEntries()
    expect(await screen.findByRole('button', { name: 'Retry' }, { timeout: 5000 })).toBeInTheDocument()
  })
})
