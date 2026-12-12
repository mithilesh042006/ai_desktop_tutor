-- Desktop Tutor: core schema
-- Every user-owned row carries user_id. Child tables use composite foreign
-- keys (parent_id, user_id) so a row can only point at a parent owned by the
-- same user. RLS then only needs `user_id = auth.uid()` on every table.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- user_settings
-- ---------------------------------------------------------------------------
create table public.user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid()
    references public.profiles(id) on delete cascade,
  preferred_language text not null default 'English',
  learning_level text not null default 'beginner'
    check (learning_level in ('beginner', 'intermediate', 'advanced')),
  voice_enabled boolean not null default true,
  voice_response_enabled boolean not null default false,
  cursor_style text not null default 'default',
  instruction_position text not null default 'near-target',
  default_learning_mode text not null default 'guided'
    check (default_learning_mode in ('learning', 'guided', 'demo', 'practice')),
  save_screenshots boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger user_settings_updated_at before update on public.user_settings
  for each row execute function public.set_updated_at();

-- Create profile + settings automatically on sign-up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)));

  insert into public.user_settings (user_id) values (new.id);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- sessions
-- ---------------------------------------------------------------------------
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references public.profiles(id) on delete cascade,
  title text not null,
  initial_question text,
  application_name text,
  mode text not null default 'guided'
    check (mode in ('learning', 'guided', 'demo', 'practice')),
  status text not null default 'in_progress'
    check (status in ('in_progress', 'paused', 'completed', 'failed')),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create index sessions_user_started_idx on public.sessions (user_id, started_at desc);

-- ---------------------------------------------------------------------------
-- lessons
-- ---------------------------------------------------------------------------
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null,
  user_id uuid not null default auth.uid(),
  title text not null,
  objective text,
  difficulty text check (difficulty in ('beginner', 'intermediate', 'advanced')),
  sequence_number integer not null check (sequence_number > 0),
  status text not null default 'in_progress'
    check (status in ('in_progress', 'completed', 'abandoned')),
  created_at timestamptz not null default now(),
  unique (session_id, sequence_number),
  unique (id, user_id),
  foreign key (session_id, user_id)
    references public.sessions (id, user_id) on delete cascade
);

create index lessons_user_idx on public.lessons (user_id);

-- ---------------------------------------------------------------------------
-- lesson_steps
-- ---------------------------------------------------------------------------
create table public.lesson_steps (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null,
  user_id uuid not null default auth.uid(),
  step_number integer not null check (step_number > 0),
  title text not null,
  instruction text not null,
  explanation text,
  target_description text,
  verification_type text,
  expected_result jsonb,
  status text not null default 'pending'
    check (status in ('pending', 'completed', 'failed', 'skipped')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (lesson_id, step_number),
  unique (id, user_id),
  foreign key (lesson_id, user_id)
    references public.lessons (id, user_id) on delete cascade
);

create index lesson_steps_user_idx on public.lesson_steps (user_id);

-- ---------------------------------------------------------------------------
-- step_verifications
-- ---------------------------------------------------------------------------
create table public.step_verifications (
  id uuid primary key default gen_random_uuid(),
  step_id uuid not null,
  user_id uuid not null default auth.uid(),
  outcome text not null
    check (outcome in ('completed', 'not_completed', 'incorrect', 'ambiguous', 'user_confirmed')),
  verification_method text not null
    check (verification_method in ('accessibility', 'vision', 'application', 'user')),
  confidence numeric check (confidence is null or (confidence >= 0 and confidence <= 1)),
  explanation text,
  created_at timestamptz not null default now(),
  foreign key (step_id, user_id)
    references public.lesson_steps (id, user_id) on delete cascade
);

create index step_verifications_step_idx on public.step_verifications (step_id);
create index step_verifications_user_idx on public.step_verifications (user_id);

-- ---------------------------------------------------------------------------
-- session_events
-- ---------------------------------------------------------------------------
create table public.session_events (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null,
  user_id uuid not null default auth.uid(),
  event_type text not null,
  event_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  foreign key (session_id, user_id)
    references public.sessions (id, user_id) on delete cascade
);

create index session_events_session_idx on public.session_events (session_id, created_at);
create index session_events_user_idx on public.session_events (user_id);

-- ---------------------------------------------------------------------------
-- learning_progress
-- ---------------------------------------------------------------------------
create table public.learning_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references public.profiles(id) on delete cascade,
  topic text not null,
  level text not null default 'beginner'
    check (level in ('beginner', 'intermediate', 'advanced')),
  completed_lessons integer not null default 0 check (completed_lessons >= 0),
  last_lesson_id uuid references public.lessons(id) on delete set null,
  last_studied_at timestamptz,
  progress_data jsonb not null default '{}'::jsonb,
  unique (user_id, topic)
);

create index learning_progress_last_lesson_idx on public.learning_progress (last_lesson_id);

-- ---------------------------------------------------------------------------
-- ai_usage: written only by the Edge Function (service role); users can read theirs.
-- ---------------------------------------------------------------------------
create table public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  request_type text not null check (request_type in ('plan', 'verify', 'locate')),
  model text not null,
  input_tokens integer,
  output_tokens integer,
  image_count integer not null default 0,
  succeeded boolean not null default true,
  created_at timestamptz not null default now()
);

create index ai_usage_user_created_idx on public.ai_usage (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles           enable row level security;
alter table public.user_settings      enable row level security;
alter table public.sessions           enable row level security;
alter table public.lessons            enable row level security;
alter table public.lesson_steps       enable row level security;
alter table public.step_verifications enable row level security;
alter table public.session_events     enable row level security;
alter table public.learning_progress  enable row level security;
alter table public.ai_usage           enable row level security;

-- profiles: read/update own (rows are created by the sign-up trigger)
create policy "profiles_select_own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- user_settings: read/update own
create policy "user_settings_select_own" on public.user_settings
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "user_settings_update_own" on public.user_settings
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Full CRUD on own rows for the session tree and progress.
do $$
declare
  t text;
begin
  foreach t in array array['sessions', 'lessons', 'lesson_steps', 'step_verifications',
                           'session_events', 'learning_progress']
  loop
    execute format(
      'create policy %I on public.%I for select to authenticated using ((select auth.uid()) = user_id)',
      t || '_select_own', t);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)',
      t || '_insert_own', t);
    execute format(
      'create policy %I on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',
      t || '_update_own', t);
    execute format(
      'create policy %I on public.%I for delete to authenticated using ((select auth.uid()) = user_id)',
      t || '_delete_own', t);
  end loop;
end;
$$;

-- ai_usage: read own only
create policy "ai_usage_select_own" on public.ai_usage
  for select to authenticated using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Grants (explicit, so the Data API works regardless of project defaults)
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon;

grant select, update on public.profiles, public.user_settings to authenticated;
grant select, insert, update, delete on
  public.sessions, public.lessons, public.lesson_steps, public.step_verifications,
  public.session_events, public.learning_progress
  to authenticated;
grant select on public.ai_usage to authenticated;
grant all on all tables in schema public to service_role;
