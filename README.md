# FundBridge

A verified two-sided platform where fundraisers and investors find each other, check each other and run funding conversations (chat, meetings, data room, deal pipeline) in one place. FundBridge never holds money, sells shares or gives investment advice.

## What it runs on

Free services only. No paid plans, no card on file, and no Docker.

| Part          | Where                                                                  |
| ------------- | ---------------------------------------------------------------------- |
| Frontend      | React + Vite + Tailwind, on your machine (Vercel later)                |
| Backend       | Node.js 22 + Express + Prisma, on your machine (Render or Koyeb later) |
| PostgreSQL 16 | Neon (free plan)                                                       |
| Redis         | Upstash (free plan)                                                    |
| Email         | Printed in the backend terminal in development                         |
| Backend tests | In memory (PGlite, fake Redis, fake mailbox), no accounts needed       |

## First-time setup

1. Install Node.js 22 and npm 10+, then run `npm install` in the project root.
2. Make a free Neon database and a free Upstash Redis database.
3. Copy `.env.example` to `backend/.env` and fill in the database and Redis addresses and the secrets. Never commit `backend/.env`. Leave `SMTP_HOST` empty so emails are printed in the terminal.
4. Create the tables and the lookup data:

```
npm run db:generate -w backend
npm run db:deploy -w backend
npm run db:seed
```

## Run

```
npm run dev
```

- App: http://localhost:5173
- API health check: http://localhost:4000/api/v1/health

## Commands

| Command                           | What it does                                                        |
| --------------------------------- | ------------------------------------------------------------------- |
| `npm run dev`                     | Run backend and frontend together                                   |
| `npm run lint`                    | ESLint                                                              |
| `npm run typecheck`               | TypeScript check for both                                           |
| `npm test`                        | Backend tests (Vitest + Supertest), then frontend tests             |
| `npm run build`                   | Build backend and frontend                                          |
| `npm run format`                  | Prettier                                                            |
| `npm run db:migrate`              | Make a new Prisma migration (development)                           |
| `npm run db:deploy -w backend`    | Apply the existing migrations                                       |
| `npm run db:seed`                 | Fill the lookup tables (sectors, stages, locations, document types) |
| `npm run db:seed:demo -w backend` | Add demo users for trying the app                                   |

## Layout

```
frontend/   React + Vite + Tailwind (pages, components, api hooks)
backend/    Express + Prisma (src/modules/<name>/ one folder per feature)
```

The data room allows only safe file types (PDF, images, Excel, Word) up to a size limit. There is no virus scanning.
