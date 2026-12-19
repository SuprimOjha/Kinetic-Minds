-- Add the operational Kinetic Trace schema without changing or deleting existing data.
-- The existing kinetic_cases table remains the source for the current MVP repository.
-- These tables provide normalized records for the resident and officer workflows.

create table if not exists public.authorities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  area text not null,
  authority_type text not null default 'local',
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('officer', 'admin')),
  authority_id uuid references public.authorities(id) on delete set null,
  is_demo boolean not null default false,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reports (
  id text primary key,
  description text not null,
  language text not null default 'ne' check (language in ('ne', 'en')),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  observed_at timestamptz not null,
  photo_path text,
  consented_to_photo_location boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.cases (
  id text primary key references public.kinetic_cases(id) on delete cascade,
  report_id text references public.reports(id) on delete set null,
  authority_id uuid references public.authorities(id) on delete set null,
  status text not null default 'new'
    check (status in ('new', 'verified', 'notice_drafted', 'approved', 'rejected')),
  priority numeric(5,2) check (priority is null or priority between 0 and 100),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.evidence (
  id uuid primary key default gen_random_uuid(),
  case_id text not null references public.cases(id) on delete cascade,
  extracted jsonb not null default '{}'::jsonb check (jsonb_typeof(extracted) = 'object'),
  confidence numeric(5,4) check (confidence is null or confidence between 0 and 1),
  model_name text,
  is_simulated boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.weather_snapshots (
  id uuid primary key default gen_random_uuid(),
  case_id text not null references public.cases(id) on delete cascade,
  source text not null,
  data_time timestamptz,
  raw jsonb not null default '{}'::jsonb check (jsonb_typeof(raw) = 'object'),
  is_simulated boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.candidate_zones (
  id uuid primary key default gen_random_uuid(),
  case_id text not null references public.cases(id) on delete cascade,
  label text not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  probability numeric(7,6) not null check (probability between 0 and 1),
  confidence text not null default 'low' check (confidence in ('low', 'medium', 'high')),
  rank integer not null check (rank > 0),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.industries_demo (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  area text not null,
  latitude double precision check (latitude is null or latitude between -90 and 90),
  longitude double precision check (longitude is null or longitude between -180 and 180),
  category text,
  is_demo boolean not null default true check (is_demo),
  created_at timestamptz not null default now()
);

create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  case_id text not null references public.cases(id) on delete cascade,
  draft_ne text not null default '',
  draft_en text not null default '',
  edited_ne text,
  status text not null default 'draft'
    check (status in ('draft', 'approved', 'rejected')),
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status <> 'approved') or (approved_by is not null and approved_at is not null))
);

create table if not exists public.case_events (
  id uuid primary key default gen_random_uuid(),
  case_id text not null references public.cases(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  actor_label text not null default 'system',
  action text not null,
  before_state jsonb,
  after_state jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.ledger_facts (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  source_name text not null,
  source_url text not null,
  source_date date,
  source_date_verified boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists reports_created_at_idx on public.reports (created_at desc);
create index if not exists reports_location_idx on public.reports (latitude, longitude);
create index if not exists cases_status_idx on public.cases (status);
create index if not exists cases_authority_idx on public.cases (authority_id);
create index if not exists cases_demo_idx on public.cases (is_demo);
create index if not exists evidence_case_created_idx on public.evidence (case_id, created_at desc);
create index if not exists weather_case_created_idx on public.weather_snapshots (case_id, created_at desc);
create index if not exists candidate_zones_case_rank_idx on public.candidate_zones (case_id, rank);
create index if not exists notices_case_created_idx on public.notices (case_id, created_at desc);
create index if not exists case_events_case_created_idx on public.case_events (case_id, created_at desc);

-- SECURITY DEFINER helpers avoid recursive profile-policy evaluation.
create or replace function public.kinetic_current_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select p.role from public.profiles p where p.id = (select auth.uid()) limit 1;
$$;

create or replace function public.kinetic_current_authority()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.authority_id from public.profiles p where p.id = (select auth.uid()) limit 1;
$$;

create or replace function public.kinetic_is_demo_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.is_demo from public.profiles p where p.id = (select auth.uid()) limit 1), false);
$$;

revoke all on function public.kinetic_current_role() from public;
revoke all on function public.kinetic_current_authority() from public;
revoke all on function public.kinetic_is_demo_user() from public;
grant execute on function public.kinetic_current_role() to authenticated;
grant execute on function public.kinetic_current_authority() to authenticated;
grant execute on function public.kinetic_is_demo_user() to authenticated;

alter table public.authorities enable row level security;
alter table public.profiles enable row level security;
alter table public.reports enable row level security;
alter table public.cases enable row level security;
alter table public.evidence enable row level security;
alter table public.weather_snapshots enable row level security;
alter table public.candidate_zones enable row level security;
alter table public.industries_demo enable row level security;
alter table public.notices enable row level security;
alter table public.case_events enable row level security;
alter table public.ledger_facts enable row level security;

-- Residents can submit reports but cannot read private report rows.
create policy "Residents can submit reports"
  on public.reports for insert to anon, authenticated
  with check (true);

-- Authenticated users can read their own profile; admins can manage all profiles.
create policy "Users can read own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.kinetic_current_role() = 'admin');

create policy "Admins manage profiles"
  on public.profiles for all to authenticated
  using (public.kinetic_current_role() = 'admin')
  with check (public.kinetic_current_role() = 'admin');

create policy "Staff read authorities"
  on public.authorities for select to authenticated
  using (public.kinetic_current_role() in ('officer', 'admin'));

create policy "Admins manage authorities"
  on public.authorities for all to authenticated
  using (public.kinetic_current_role() = 'admin')
  with check (public.kinetic_current_role() = 'admin');

create policy "Staff read assigned cases"
  on public.cases for select to authenticated
  using (
    public.kinetic_current_role() = 'admin'
    or (
      public.kinetic_current_role() = 'officer'
      and is_demo = public.kinetic_is_demo_user()
      and (public.kinetic_current_authority() is null or authority_id = public.kinetic_current_authority())
    )
  );

create policy "Staff update assigned cases"
  on public.cases for update to authenticated
  using (
    public.kinetic_current_role() = 'admin'
    or (
      public.kinetic_current_role() = 'officer'
      and is_demo = public.kinetic_is_demo_user()
      and (public.kinetic_current_authority() is null or authority_id = public.kinetic_current_authority())
    )
  )
  with check (
    public.kinetic_current_role() = 'admin'
    or (
      public.kinetic_current_role() = 'officer'
      and is_demo = public.kinetic_is_demo_user()
      and (public.kinetic_current_authority() is null or authority_id = public.kinetic_current_authority())
    )
  );

create policy "Staff read case evidence"
  on public.evidence for select to authenticated
  using (exists (
    select 1 from public.cases c where c.id = evidence.case_id
  ));

create policy "Staff read case weather"
  on public.weather_snapshots for select to authenticated
  using (exists (
    select 1 from public.cases c where c.id = weather_snapshots.case_id
  ));

create policy "Staff read candidate zones"
  on public.candidate_zones for select to authenticated
  using (exists (
    select 1 from public.cases c where c.id = candidate_zones.case_id
  ));

create policy "Staff read notices"
  on public.notices for select to authenticated
  using (exists (
    select 1 from public.cases c where c.id = notices.case_id
  ));

create policy "Staff create notices"
  on public.notices for insert to authenticated
  with check (exists (
    select 1 from public.cases c where c.id = notices.case_id
  ));

create policy "Staff update notices"
  on public.notices for update to authenticated
  using (exists (
    select 1 from public.cases c where c.id = notices.case_id
  ))
  with check (exists (
    select 1 from public.cases c where c.id = notices.case_id
  ));

create policy "Staff read case events"
  on public.case_events for select to authenticated
  using (exists (
    select 1 from public.cases c where c.id = case_events.case_id
  ));

create policy "Staff add case events"
  on public.case_events for insert to authenticated
  with check (
    actor_id = (select auth.uid())
    and exists (select 1 from public.cases c where c.id = case_events.case_id)
  );

create policy "Staff read ledger facts"
  on public.ledger_facts for select to authenticated
  using (public.kinetic_current_role() in ('officer', 'admin'));

create policy "Admins manage ledger facts"
  on public.ledger_facts for all to authenticated
  using (public.kinetic_current_role() = 'admin')
  with check (public.kinetic_current_role() = 'admin');

create policy "Staff read demo industries"
  on public.industries_demo for select to authenticated
  using (public.kinetic_current_role() in ('officer', 'admin'));

create policy "Admins manage demo industries"
  on public.industries_demo for all to authenticated
  using (public.kinetic_current_role() = 'admin')
  with check (public.kinetic_current_role() = 'admin');

-- The report-photo bucket is private. Residents may upload image files only;
-- reads are restricted to authenticated staff and should use signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('report-photos', 'report-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Residents upload report photos"
  on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'report-photos');

create policy "Staff read report photos"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'report-photos'
    and public.kinetic_current_role() in ('officer', 'admin')
  );

-- Restrict direct access to the service-backed data tables. API routes can use
-- the server-only Supabase secret key; authenticated access is governed by RLS.
revoke all on public.reports, public.cases, public.evidence, public.weather_snapshots,
  public.candidate_zones, public.industries_demo, public.authorities, public.notices,
  public.case_events, public.ledger_facts, public.profiles from anon;
grant select, insert on public.reports to authenticated;
grant select on public.authorities, public.industries_demo, public.ledger_facts to authenticated;
grant select, update on public.cases to authenticated;
grant select, insert, update on public.notices to authenticated;
grant select, insert on public.case_events to authenticated;
grant select on public.evidence, public.weather_snapshots, public.candidate_zones to authenticated;
grant select, update on public.profiles to authenticated;
