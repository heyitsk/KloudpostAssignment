# Crowd Management System – Dashboard

Single-page dashboard for live and historical crowd analytics: login, overview (occupancy, footfall, dwell time, demographics), crowd entries, and real-time Socket.IO alerts.

## Stack

- React 19 + TypeScript, built with Vite
- Tailwind CSS v4
- shadcn/ui (Radix primitives)

## Getting started

```bash
cp .env.example .env
npm install
npm run dev
```

| Script            | Description                    |
| ----------------- | ------------------------------ |
| `npm run dev`     | Start the dev server           |
| `npm run build`   | Type-check and build to `dist` |
| `npm run preview` | Serve the production build     |
| `npm run lint`    | Lint with oxlint               |
| `npm test`        | Run unit/integration tests     |

## Project structure

```
src/
  app/          router, route guards, global providers
  features/     feature modules (auth: provider, token storage, login form)
  lib/api/      fetch client (auth header, errors, 401/403 handling) and endpoint calls
  components/   app shell (layout) and shadcn/ui primitives (ui/)
  pages/        route-level pages (code-split)
```

## Authentication

- `POST /api/auth/login` returns a JWT (1 hour lifetime). It is stored in `localStorage`, never logged, and never placed in URLs.
- Every authenticated request sends `Authorization: Bearer <token>`. A `401`/`403` response signs the user out and shows a "session expired" notice.
- The session also ends automatically when the token expires, and signing in or out is synced across browser tabs.
- Protected routes redirect to `/login` and return the user to the page they originally requested after login.

## Environment

| Variable            | Description                                  |
| ------------------- | -------------------------------------------- |
| `VITE_API_BASE_URL` | Backend base URL (REST API and Socket.IO)    |

## Deployment (Render)

`render.yaml` defines a Render static site: it runs `npm ci && npm run build`, publishes `dist/`, and rewrites all paths to `index.html` so client-side routes work on refresh.
