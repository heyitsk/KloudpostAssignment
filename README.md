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

## Environment

| Variable            | Description                                  |
| ------------------- | -------------------------------------------- |
| `VITE_API_BASE_URL` | Backend base URL (REST API and Socket.IO)    |

## Deployment (Render)

`render.yaml` defines a Render static site: it runs `npm ci && npm run build`, publishes `dist/`, and rewrites all paths to `index.html` so client-side routes work on refresh.
