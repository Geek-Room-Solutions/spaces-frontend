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

Vercel (the Geek Room team's `spaces-frontend` project) deploys every push to `main` to
spaces.geekroom.co.in and every pull request to a preview URL. Server code runs in Mumbai
(`bom1`, set in `vercel.json`), next to the API. Set `API_URL`, `EDGE_PROXY_SECRET`,
`NEXT_PUBLIC_SITE_URL` and `STORAGE_PUBLIC_URL` in the project's environment variables.
GitHub Actions runs the checks and a production build on pushes to `main` and pull requests.
