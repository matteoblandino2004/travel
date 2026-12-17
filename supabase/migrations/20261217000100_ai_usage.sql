-- One row per AI recommendation request, so the recommend function can cap calls per user per day.
-- Row-level security is on with no policies: only the service role (edge functions) can read or write it.
create table public.ai_requests (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index ai_requests_user_time_idx on public.ai_requests (user_id, created_at desc);
alter table public.ai_requests enable row level security;
