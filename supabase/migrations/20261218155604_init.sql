-- Wayfarer schema: profiles, friends, travel data, moderation, photo storage.
-- Every row is owned by a user. Friends (accepted, not blocked) can read each other's travel data.

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_.]{3,24}$'),
  display_name text not null default '',
  taste jsonb,
  created_at timestamptz not null default now()
);

-- Create a profile automatically when someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base text := lower(regexp_replace(coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1), 'traveler'), '[^a-z0-9_.]', '', 'gi'));
  candidate text;
begin
  if length(base) < 3 then base := base || 'traveler'; end if;
  base := left(base, 20);
  candidate := base;
  while exists (select 1 from public.profiles where username = candidate) loop
    candidate := base || floor(random() * 9000 + 1000)::text;
  end loop;
  insert into public.profiles (id, username, display_name)
  values (new.id, candidate, coalesce(new.raw_user_meta_data ->> 'display_name', candidate));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Friends, blocks, reports
-- ---------------------------------------------------------------------------
create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  check (requester_id <> addressee_id)
);
create unique index friendships_pair_idx
  on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));

create table public.blocks (
  blocker_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid default auth.uid() references public.profiles (id) on delete set null,
  target_user_id uuid references public.profiles (id) on delete set null,
  photo_id uuid,
  reason text not null,
  created_at timestamptz not null default now()
);

-- Is `other` an accepted, unblocked friend of the current user?
create or replace function public.is_friend(other uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from friendships f
    where f.status = 'accepted'
      and ((f.requester_id = auth.uid() and f.addressee_id = other)
        or (f.addressee_id = auth.uid() and f.requester_id = other))
  ) and not exists (
    select 1 from blocks b
    where (b.blocker_id = auth.uid() and b.blocked_id = other)
       or (b.blocker_id = other and b.blocked_id = auth.uid())
  );
$$;

create or replace function public.can_see(owner uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select owner = auth.uid() or public.is_friend(owner);
$$;

-- ---------------------------------------------------------------------------
-- Travel data
-- ---------------------------------------------------------------------------
create table public.visits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  city text,
  start_date date,
  end_date date,
  notes text,
  created_at timestamptz not null default now()
);

create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  city text,
  kind text not null check (kind in ('activity', 'food')),
  name text not null,
  category text not null,
  rating numeric(3, 1) not null check (rating between 1 and 10),
  price_level smallint check (price_level between 1 and 4),
  notes text,
  date date,
  created_at timestamptz not null default now()
);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  storage_path text not null,
  caption text,
  taken_at timestamptz,
  width int,
  height int,
  created_at timestamptz not null default now()
);

create table public.journeys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  mode text not null check (mode in ('flight', 'train')),
  number text,
  carrier text,
  date date not null,
  dep_time text,
  arr_time text,
  from_code text,
  from_name text not null,
  from_country text not null,
  from_lat double precision not null,
  from_lon double precision not null,
  to_code text,
  to_name text not null,
  to_country text not null,
  to_lat double precision not null,
  to_lon double precision not null,
  distance_km double precision not null,
  duration_min int,
  seat text,
  notes text,
  created_at timestamptz not null default now()
);

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  city text,
  start_date date,
  end_date date,
  notes text,
  created_at timestamptz not null default now()
);

create table public.plan_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  plan_id uuid not null references public.plans (id) on delete cascade,
  kind text not null check (kind in ('activity', 'food', 'place')),
  name text not null,
  category text,
  notes text,
  done boolean not null default false,
  source text not null default 'me' check (source in ('me', 'ai', 'friend')),
  created_at timestamptz not null default now()
);

create index visits_user_idx on public.visits (user_id);
create index experiences_user_idx on public.experiences (user_id);
create index experiences_country_idx on public.experiences (country_code);
create index photos_user_idx on public.photos (user_id);
create index photos_country_idx on public.photos (country_code);
create index journeys_user_idx on public.journeys (user_id);
create index plans_user_idx on public.plans (user_id);
create index plan_items_plan_idx on public.plan_items (plan_id);

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.visits enable row level security;
alter table public.experiences enable row level security;
alter table public.photos enable row level security;
alter table public.journeys enable row level security;
alter table public.plans enable row level security;
alter table public.plan_items enable row level security;

create policy "profiles are readable by signed-in users" on public.profiles
  for select to authenticated using (true);
create policy "users update their own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "see own friendships" on public.friendships
  for select to authenticated using (auth.uid() in (requester_id, addressee_id));
create policy "send friend requests" on public.friendships
  for insert to authenticated
  with check (
    requester_id = auth.uid() and status = 'pending'
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = addressee_id and b.blocked_id = auth.uid())
         or (b.blocker_id = auth.uid() and b.blocked_id = addressee_id)
    )
  );
create policy "accept friend requests" on public.friendships
  for update to authenticated
  using (addressee_id = auth.uid()) with check (addressee_id = auth.uid() and status = 'accepted');
create policy "remove friendships" on public.friendships
  for delete to authenticated using (auth.uid() in (requester_id, addressee_id));

create policy "see own blocks" on public.blocks
  for select to authenticated using (blocker_id = auth.uid());
create policy "block users" on public.blocks
  for insert to authenticated with check (blocker_id = auth.uid());
create policy "unblock users" on public.blocks
  for delete to authenticated using (blocker_id = auth.uid());

create policy "file reports" on public.reports
  for insert to authenticated with check (reporter_id = auth.uid());

-- Same rules for every travel table: friends read, owners write.
do $$
declare t text;
begin
  foreach t in array array['visits', 'experiences', 'photos', 'journeys', 'plans', 'plan_items'] loop
    execute format('create policy "owner or friends read" on public.%I for select to authenticated using (public.can_see(user_id))', t);
    execute format('create policy "owner inserts" on public.%I for insert to authenticated with check (user_id = auth.uid())', t);
    execute format('create policy "owner updates" on public.%I for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('create policy "owner deletes" on public.%I for delete to authenticated using (user_id = auth.uid())', t);
  end loop;
end;
$$;

-- A plan item can only be added to a plan you own.
create policy "items belong to own plans" on public.plan_items
  as restrictive for insert to authenticated
  with check (exists (select 1 from public.plans p where p.id = plan_id and p.user_id = auth.uid()));

-- ---------------------------------------------------------------------------
-- Photo storage: private bucket, one folder per user (<user id>/<file>)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 10485760, array['image/jpeg', 'image/png', 'image/heic', 'image/webp'])
on conflict (id) do nothing;

create policy "upload own photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "owner or friends view photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'photos' and public.can_see(((storage.foldername(name))[1])::uuid));
create policy "delete own photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
