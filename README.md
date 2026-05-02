# StudyPlanner — AI-powered scheduling for students

StudyPlanner is a multi-agent AI scheduling web app that helps university students manage their workload intelligently. Students describe tasks in natural language (or paste a calendar link, forward a message, or upload a PDF) and five specialised AI agents handle the rest: extracting tasks, estimating duration from personal history, scheduling the week around energy levels and commitments, monitoring execution, and learning from feedback over time.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                         Next.js 14 App                        │
│  ┌────────────┐  ┌────────────┐  ┌──────────────────────┐   │
│  │  /today    │  │  /tasks    │  │  /week  │  /insights  │   │
│  └────────────┘  └────────────┘  └──────────────────────┘   │
│            ↕ Zustand store + SSE (agent-stream)               │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │              API Routes (/api/*)                         │ │
│  └─────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
         ↕                    ↕                    ↕
┌──────────────┐   ┌────────────────┐   ┌──────────────────┐
│  5 AI Agents │   │  Supabase      │   │  Upstash Redis   │
│  (Anthropic) │   │  Postgres+Auth │   │  (pub/sub SSE)   │
└──────────────┘   └────────────────┘   └──────────────────┘

Agents:
  1. Intake    — parse raw text/ical/pdf/message → Task[]
  2. Estimation— duration confidence interval + Pomodoro breakdown
  3. Scheduler — deterministic constraint-satisfaction → schedule_slots
  4. Monitor   — detect overruns, surface gentle suggestions
  5. Memory    — per-user priors from feedback (no LLM)
```

---

## Prerequisites

- Node.js 20+
- npm (or pnpm/yarn)
- [Supabase](https://supabase.com) project (free tier works)
- [Anthropic API key](https://console.anthropic.com)
- [Upstash Redis](https://upstash.com) database (free tier works)

---

## Setup in 5 steps

**1. Clone and install**

```bash
git clone <repo-url>
cd planner
npm install
```

**2. Configure environment**

```bash
cp .env.local.example .env.local
```

Edit `.env.local` with your credentials:

| Variable | Where to find it |
|---|---|
| `ANTHROPIC_API_KEY` | console.anthropic.com → API Keys |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Dashboard → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Dashboard → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Dashboard → Settings → API |
| `UPSTASH_REDIS_REST_URL` | Upstash Console → Database → REST API |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Console → Database → REST API |

**3. Run database migrations**

In your Supabase project dashboard, go to **SQL Editor** and run the two migration files in order:

1. `supabase/migrations/001_schema.sql`
2. `supabase/migrations/002_rls.sql`

Also create a Storage bucket named `task-documents` (Supabase Dashboard → Storage → New bucket, set to Public).

**4. Start the dev server**

```bash
npm run dev
```

**5. Open the app**

Visit http://localhost:3000 — you'll be redirected to the login page.

---

## Deployment (Vercel)

Add these environment variables in the Vercel dashboard:

```
ANTHROPIC_API_KEY
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
UPSTASH_REDIS_REST_URL
UPSTASH_REDIS_REST_TOKEN
NEXT_PUBLIC_APP_URL          (set to your Vercel deployment URL)
CRON_SECRET                  (any random string — used to secure cron routes)
```

The `vercel.json` file configures Vercel Cron to run the monitor agent every 5 minutes and generate daily summaries at 21:00.

---

## Agent overview

| Agent | Role |
|---|---|
| **Intake** | Transforms any raw user input (text, iCal URL, PDF, forwarded message) into structured `Task[]`. Only agent that touches unstructured text. |
| **Estimation** | Predicts task duration as a min/max confidence interval, personalised to the user's historical completion times via the Memory agent. |
| **Scheduler** | Places tasks into time slots using a deterministic constraint-satisfaction algorithm respecting energy levels, reserved slots, and task priority. |
| **Monitor** | Detects when a task is running over time (20% overrun threshold) and generates a friendly, actionable suggestion via Anthropic. |
| **Memory** | Computes per-user duration priors from historical feedback. Pure data computation — no LLM. Feeds into Estimation as an adjustment factor. |

---

## Running tests

Integration tests make real Anthropic API calls and require Supabase credentials:

```bash
TEST_USER_ID=<valid-uuid> npm test
```
