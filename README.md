# GR Platform Frontend — Web


The public site, builder dashboard and organizer console for [Geek Room](https://geekroom.co.in)
programs: discover hackathons, vibe-a-thons, meetups and hiring challenges, register solo or with
a team, and run events end to end.


This is the web half of the platform. All data and business rules live in the API
([gr-platform-backend](https://github.com/namannn04/gr-platform-backend)); the super admin
console is [gr-platform-admin](https://github.com/namannn04/gr-platform-admin).

## Stack

Next.js 15 (App Router, React 19, Server Actions), TypeScript, Tailwind CSS v4, Better Auth
client. No database access: every read and write goes through the API.

## How it talks to the API

```
browser ──► this site (Vercel) ──► API (AWS)
            │  middleware.ts: /api/*, /email/unsubscribe → API, with the edge key
            │  server components / actions: src/lib/api → API, forwarding the session cookie
```

- **Same origin for the browser.** Auth requests (`/api/auth/*`) and client-side fetches go to
  this site and are proxied, so session cookies stay first-party and host-only.
- **Edge key.** Every proxied or server-side request carries `X-GR-Edge-Key`
  (`EDGE_PROXY_SECRET`) and the visitor's IP, which the API trusts only alongside the key.
- **Server actions keep their shape.** Forms post to the same server actions as before; each one
  forwards the form to the API (`src/lib/api/actions.ts`) and then revalidates the same pages.

## Project structure

```
src/
  app/
    (site)/          public site + builder routes (programs, register, dashboard, profile…)
    (console)/       organizer console (/organizer/...)
    certificates/    printable certificates
    og/              Open Graph images
  components/        ui primitives, console, forms and one folder per feature
  content/           marketing content: offerings, blog, team, partners
  lib/               pure helpers (dates, formats, eligibility, routes…)
  lib/api/           server-side API client and typed domain modules
  server/            server actions and console access helpers (BFF layer)
  middleware.ts      same-origin gateway to the API
```

## Getting started

```bash
cp .env.example .env.local   # point API_URL at a running API, same EDGE_PROXY_SECRET
pnpm install
pnpm dev                     # http://localhost:3000
```

Run the API locally first (see the backend README). Its `SITE_URL` must be
`http://localhost:3000`.

## Scripts

| Script                         | What it does                    |
| ------------------------------ | ------------------------------- |
| `pnpm dev` / `build` / `start` | Next.js                         |
| `pnpm check`                   | lint + typecheck + format check |

## Deployment

Vercel, on the public domain. Set the variables from `.env.example` in the project. The full,
ordered production cutover is in the backend's `docs/CUTOVER.md`.
