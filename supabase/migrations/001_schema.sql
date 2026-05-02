-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ── USERS (extends Supabase auth.users) ──────────────────────────────────
create table public.user_profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  display_name    text,
  timezone        text not null default 'UTC',
  weekly_template jsonb not null default '{
    "mon": {"start": "08:00", "end": "22:00", "available": true},
    "tue": {"start": "08:00", "end": "22:00", "available": true},
    "wed": {"start": "08:00", "end": "22:00", "available": true},
    "thu": {"start": "08:00", "end": "22:00", "available": true},
    "fri": {"start": "08:00", "end": "22:00", "available": true},
    "sat": {"start": "10:00", "end": "20:00", "available": true},
    "sun": {"start": "10:00", "end": "20:00", "available": false}
  }',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ── TASKS ─────────────────────────────────────────────────────────────────
create type task_category as enum ('must_do', 'want_do');
create type task_type     as enum ('study', 'work', 'leisure', 'appointment', 'other');
create type task_status   as enum ('pending', 'scheduled', 'in_progress', 'done', 'deferred', 'cancelled');
create type task_source   as enum ('text', 'ical', 'document', 'message', 'manual');

create table public.tasks (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  title           text not null,
  description     text,
  category        task_category not null default 'must_do',
  type            task_type not null default 'study',
  status          task_status not null default 'pending',
  estimated_min   integer,
  estimated_max   integer,
  confidence      numeric(3,2),
  estimation_reasoning text,
  actual_minutes  integer,
  due_at          timestamptz,
  is_recurring    boolean not null default false,
  recurrence_rule text,
  parent_id       uuid references public.tasks(id) on delete cascade,
  source          task_source not null default 'text',
  doc_url         text,
  external_uid    text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index tasks_user_id_idx  on public.tasks(user_id);
create index tasks_due_at_idx   on public.tasks(due_at);
create index tasks_status_idx   on public.tasks(status);
create index tasks_parent_idx   on public.tasks(parent_id);

-- ── SCHEDULE SLOTS ────────────────────────────────────────────────────────
create table public.schedule_slots (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  task_id         uuid not null references public.tasks(id) on delete cascade,
  date            date not null,
  start_time      time not null,
  end_time        time not null,
  pomodoro_index  integer,
  is_break        boolean not null default false,
  created_at      timestamptz not null default now()
);

create index slots_user_date_idx on public.schedule_slots(user_id, date);

-- ── RESERVED SLOTS ────────────────────────────────────────────────────────
create type day_of_week as enum ('mon','tue','wed','thu','fri','sat','sun');

create table public.reserved_slots (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  label       text not null,
  day_of_week day_of_week not null,
  start_time  time not null,
  end_time    time not null,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ── ENERGY LOGS ───────────────────────────────────────────────────────────
create type energy_level as enum ('low', 'medium', 'high');

create table public.energy_logs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  date       date not null,
  level      energy_level not null,
  set_at     timestamptz not null default now(),
  unique(user_id, date)
);

-- ── FEEDBACK ──────────────────────────────────────────────────────────────
create table public.feedback (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  task_id         uuid not null references public.tasks(id) on delete cascade,
  actual_minutes  integer not null,
  difficulty      integer check (difficulty between 1 and 5),
  notes           text,
  created_at      timestamptz not null default now()
);

-- ── AGENT LOGS ────────────────────────────────────────────────────────────
create type agent_name as enum ('intake','estimation','scheduler','monitor','memory');

create table public.agent_logs (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  agent           agent_name not null,
  input_summary   text,
  output_summary  text,
  latency_ms      integer,
  error           text,
  created_at      timestamptz not null default now()
);

-- ── DAILY SUMMARIES ───────────────────────────────────────────────────────
create table public.daily_summaries (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users(id) on delete cascade,
  date                date not null,
  summary_text        text not null,
  productivity_score  integer check (productivity_score between 0 and 10),
  tasks_planned       integer not null default 0,
  tasks_done          integer not null default 0,
  created_at          timestamptz not null default now(),
  unique(user_id, date)
);
