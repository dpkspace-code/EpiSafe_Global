-- ================================================================
-- EpiSafe Global — Initial Database Schema
-- Run this in your NEW Supabase project SQL Editor
-- ================================================================

-- ----------------------------------------------------------------
-- SCHOOLS — one row per school, created by a manager on first login
-- ----------------------------------------------------------------
create table public.schools (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  school_name text not null,
  country text not null,
  region text not null,
  school_type text,
  manager_name text not null,
  join_code text unique not null,
  manager_user_id uuid references auth.users(id) on delete set null
);

alter table public.schools enable row level security;

create policy "Manager owns their school"
  on public.schools for all
  using (manager_user_id = auth.uid())
  with check (manager_user_id = auth.uid());

create policy "Authenticated users can look up schools by join code"
  on public.schools for select
  using (auth.role() = 'authenticated');

-- ----------------------------------------------------------------
-- LEARNERS — registered learner health profiles
-- ----------------------------------------------------------------
create table public.learners (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  user_id uuid references auth.users(id) on delete cascade,
  school_id uuid references public.schools(id) on delete set null,
  full_name text not null,
  grade text,
  gender text,
  country text,
  region text,
  school text,
  has_seizures text,
  seizure_type text,
  medication text,
  triggers text,
  emergency_contact_name text,
  emergency_contact_phone text,
  emergency_contact_email text,
  action_plan text,
  status text default 'pending',
  risk_level text,
  risk_score integer
);

alter table public.learners enable row level security;

create policy "Learner can insert own record"
  on public.learners for insert
  with check (user_id = auth.uid());

create policy "Learner can read own record"
  on public.learners for select
  using (user_id = auth.uid());

create policy "Manager can read all learners"
  on public.learners for select
  using (
    exists (
      select 1 from auth.users
      where id = auth.uid()
      and raw_user_meta_data->>'role' = 'manager'
    )
  );

create policy "Manager can update learners"
  on public.learners for update
  using (
    exists (
      select 1 from auth.users
      where id = auth.uid()
      and raw_user_meta_data->>'role' = 'manager'
    )
  );

create policy "Manager can delete learners"
  on public.learners for delete
  using (
    exists (
      select 1 from auth.users
      where id = auth.uid()
      and raw_user_meta_data->>'role' = 'manager'
    )
  );

-- ----------------------------------------------------------------
-- STAFF_REGISTRY — registered staff health profiles
-- ----------------------------------------------------------------
create table public.staff_registry (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  user_id uuid references auth.users(id) on delete cascade,
  school_id uuid references public.schools(id) on delete set null,
  full_name text not null,
  staff_type text,
  department text,
  country text,
  region text,
  school text,
  has_seizures text,
  seizure_type text,
  medication text,
  emergency_contact_name text,
  emergency_contact_phone text,
  emergency_contact_email text,
  risk_level text,
  risk_score integer,
  status text default 'pending'
);

alter table public.staff_registry enable row level security;

create policy "Staff can insert own record"
  on public.staff_registry for insert
  with check (user_id = auth.uid());

create policy "Staff can read own record"
  on public.staff_registry for select
  using (user_id = auth.uid());

create policy "Manager can read all staff"
  on public.staff_registry for select
  using (
    exists (
      select 1 from auth.users
      where id = auth.uid()
      and raw_user_meta_data->>'role' = 'manager'
    )
  );

create policy "Manager can update staff"
  on public.staff_registry for update
  using (
    exists (
      select 1 from auth.users
      where id = auth.uid()
      and raw_user_meta_data->>'role' = 'manager'
    )
  );

create policy "Manager can delete staff"
  on public.staff_registry for delete
  using (
    exists (
      select 1 from auth.users
      where id = auth.uid()
      and raw_user_meta_data->>'role' = 'manager'
    )
  );

-- ----------------------------------------------------------------
-- SCREENER_RESPONSES — raw screener answers (learners)
-- ----------------------------------------------------------------
create table public.screener_responses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  user_id uuid references auth.users(id) on delete cascade,
  learner_name text,
  grade text,
  answers jsonb,
  risk_score integer,
  risk_level text
);

alter table public.screener_responses enable row level security;

create policy "Anyone authenticated can insert screener response"
  on public.screener_responses for insert
  with check (auth.role() = 'authenticated');

create policy "Manager can read all screener responses"
  on public.screener_responses for select
  using (
    exists (
      select 1 from auth.users
      where id = auth.uid()
      and raw_user_meta_data->>'role' = 'manager'
    )
  );

-- ----------------------------------------------------------------
-- Indexes
-- ----------------------------------------------------------------
create index learners_status_idx on public.learners(status);
create index learners_school_id_idx on public.learners(school_id);
create index staff_status_idx on public.staff_registry(status);
create index staff_school_id_idx on public.staff_registry(school_id);
create index schools_join_code_idx on public.schools(join_code);

-- Done! Verify with:
-- select table_name from information_schema.tables where table_schema = 'public';
