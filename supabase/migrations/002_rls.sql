-- Enable RLS on all user tables
alter table public.user_profiles    enable row level security;
alter table public.tasks            enable row level security;
alter table public.schedule_slots   enable row level security;
alter table public.reserved_slots   enable row level security;
alter table public.energy_logs      enable row level security;
alter table public.feedback         enable row level security;
alter table public.agent_logs       enable row level security;
alter table public.daily_summaries  enable row level security;

-- Policy template: users can only see and modify their own rows
create policy "own rows" on public.user_profiles    for all using (id = auth.uid());
create policy "own rows" on public.tasks            for all using (user_id = auth.uid());
create policy "own rows" on public.schedule_slots   for all using (user_id = auth.uid());
create policy "own rows" on public.reserved_slots   for all using (user_id = auth.uid());
create policy "own rows" on public.energy_logs      for all using (user_id = auth.uid());
create policy "own rows" on public.feedback         for all using (user_id = auth.uid());
create policy "own rows" on public.agent_logs       for all using (user_id = auth.uid());
create policy "own rows" on public.daily_summaries  for all using (user_id = auth.uid());
