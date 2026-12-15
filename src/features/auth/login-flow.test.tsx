import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/providers'
import { routes } from '@/app/routes'
import { makeTestJwt } from '@/test/jwt'
import { TOKEN_STORAGE_KEY } from './token-storage'

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function renderApp(initialPath: string) {
  const router = createMemoryRouter(routes, { initialEntries: [initialPath] })
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return router
}

async function findLoginForm() {
  await screen.findByRole('heading', { name: /welcome to the crowd management system/i })
  return {
    email: screen.getByLabelText(/^log in/i, { selector: 'input' }),
    password: screen.getByLabelText(/^password/i, { selector: 'input' }),
    submit: screen.getByRole('button', { name: /^login$/i }),
  }
}

describe('login flow', () => {
  it('redirects an unauthenticated visitor to the login page', async () => {
    const router = renderApp('/entries')
    await findLoginForm()
    expect(router.state.location.pathname).toBe('/login')
  })

  it('shows validation errors and does not call the API for an empty form', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderApp('/login')
    const { submit } = await findLoginForm()

    await user.click(submit)

    expect(await screen.findByText('Login ID is required')).toBeInTheDocument()
    expect(screen.getByText('Password is required')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('toggles password visibility', async () => {
    const user = userEvent.setup()
    renderApp('/login')
    const { password } = await findLoginForm()

    expect(password).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: /show password/i }))
    expect(password).toHaveAttribute('type', 'text')
    await user.click(screen.getByRole('button', { name: /hide password/i }))
    expect(password).toHaveAttribute('type', 'password')
  })

  it('shows an inline error and clears the password on invalid credentials', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(401, { errorMessage: 'Invalid credentials' })))
    const user = userEvent.setup()
    const router = renderApp('/login')
    const { email, password, submit } = await findLoginForm()

    // A plain login ID (not an email address) is accepted and sent to the API.
    await user.type(email, 'Parking_solutions')
    await user.type(password, 'wrong-password')
    await user.click(submit)

    expect(await screen.findByText('Invalid login ID or password.')).toBeInTheDocument()
    expect(password).toHaveValue('')
    expect(router.state.location.pathname).toBe('/login')
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })

  it('signs in and returns the user to the page they originally requested', async () => {
    const token = makeTestJwt({ name: 'Test User' })
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { token }))
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    const router = renderApp('/entries')
    const { email, password, submit } = await findLoginForm()

    await user.type(email, '  test@test.com ')
    await user.type(password, '1234567890')
    await user.click(submit)

    await waitFor(() => expect(router.state.location.pathname).toBe('/entries'))
    expect(await screen.findByRole('heading', { level: 1, name: 'Crowd Entries' })).toBeInTheDocument()
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe(token)

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toMatch(/\/api\/auth\/login$/)
    expect(JSON.parse(init.body)).toEqual({ email: 'test@test.com', password: '1234567890' })
    expect(init.headers).not.toHaveProperty('Authorization')
  })

  it('keeps a stored, unexpired session across reloads', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, makeTestJwt({ name: 'Returning User' }))
    const router = renderApp('/login')

    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard'))
    expect(await screen.findByRole('button', { name: /account menu for returning user/i })).toBeInTheDocument()
  })

  it('discards an expired stored token and asks the user to log in', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, makeTestJwt({}, -60))
    const router = renderApp('/dashboard')

    await findLoginForm()
    expect(router.state.location.pathname).toBe('/login')
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })
})
