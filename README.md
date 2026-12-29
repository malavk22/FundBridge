# FundBridge

A verified two-sided platform where fundraisers and investors find each other, check each other and run funding conversations (chat, meetings, data room, deal pipeline) in one place. FundBridge never holds money, sells shares or gives investment advice.

## Requirements

- Node.js 22 (20 or newer works), npm 10+
- Docker Desktop (Postgres, Redis, MinIO, Mailpit)

## First-time setup

```
npm install
cp .env.example .env
npm run db:generate -w backend
docker compose up -d
```

## Run

```
npm run dev
```

- Client: http://localhost:5173
- API health check: http://localhost:4000/api/v1/health (200 when Postgres, Redis and MinIO are all reachable, 503 otherwise)
- Mailpit (caught emails): http://localhost:8025
- MinIO console: http://localhost:9001 (minioadmin / minioadmin)

ClamAV (virus scanning) is optional and heavy. Start it with `docker compose --profile scan up -d`, or keep `SKIP_VIRUS_SCAN=true` in `.env`.

## Commands

| Command                | What it does                                                   |
| ---------------------- | -------------------------------------------------------------- |
| `npm run dev`          | Run server and client together                                 |
| `npm run lint`         | ESLint                                                         |
| `npm run typecheck`    | TypeScript check for server and client                         |
| `npm test`             | Server tests (Vitest + Supertest)                              |
| `npm run build`        | Build server and client                                        |
| `npm run format`       | Prettier                                                       |
| `npm run db:migrate`   | Apply the Prisma migrations (needs Postgres running)           |
| `npm run db:seed`      | Fill the lookup tables (sectors, stages, locations, doc types) |
| `docker compose up -d` | Start Postgres, Redis, MinIO, Mailpit                          |

`db:seed` only fills the lookup tables for now. The full demo data and `db:reset` arrive with the seed data milestone (M6).

## Layout

```
frontend/   React + Vite + Tailwind
backend/    Express + Prisma (src/modules/<name>/ one folder per feature)
docker/   Postgres init script
```
