-- Leaderboard. Anyone can read, players can only add their own scores

create table public.scores (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  value integer not null check (value >= 0),
  created_at timestamptz not null default now()
);

create index scores_value_idx on public.scores (value desc);
create index scores_user_id_idx on public.scores (user_id);

alter table public.scores enable row level security;

-- Start from nothing, some projects grant everything on new tables by default
revoke all on public.scores from anon, authenticated;
grant select (id, value, created_at) on public.scores to anon, authenticated;
grant insert (value) on public.scores to authenticated;
grant all on public.scores to service_role;

create policy "Scores are public"
  on public.scores for select
  to anon, authenticated
  using (true);

create policy "Players add their own scores"
  on public.scores for insert
  to authenticated
  with check ((select auth.uid()) = user_id);
