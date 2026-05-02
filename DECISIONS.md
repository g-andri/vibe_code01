# DECISIONS.md

Deviations from spec and non-obvious implementation choices.

## 2025-05-02 — create-next-app src directory
`create-next-app@14` with `--yes` defaults to no src/ directory. We manually moved `app/` into `src/` post-scaffold and updated `tsconfig.json` paths to `"@/*": ["./src/*"]`.

## 2025-05-02 — next.config renamed
`create-next-app@14` generates `next.config.mjs`; renamed to `next.config.ts` as per spec and converted to TypeScript syntax.

## 2025-05-02 — BullMQ with Upstash Redis
Upstash Redis uses a REST API, not a native Redis TCP connection. BullMQ requires a native Redis connection (ioredis). To bridge this, we use `@upstash/redis` for pub/sub SSE and `ioredis` with Upstash's Redis connection URL for BullMQ queues. This requires `UPSTASH_REDIS_URL` (redis:// or rediss://) in addition to the REST token. Documented in redis.ts.

## 2025-05-02 — TaskRelationGraph with Recharts instead of D3
The spec suggests "Recharts or a lightweight D3 call." We use Recharts throughout for consistency since it's already a dependency. The force-directed graph is approximated with a scatter chart with custom lines.

## 2025-05-02 — Monitor Agent polling via setInterval in API
BullMQ repeatable jobs require a persistent worker process, which conflicts with Vercel serverless. The monitor polling is implemented as a Next.js cron route (`/api/cron/monitor`) intended to be called by Vercel Cron every 5 minutes. Vercel.json configures this.
