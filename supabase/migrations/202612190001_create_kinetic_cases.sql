-- Kinetic Trace persistent case storage.
-- Full CaseRecord JSON is retained in one JSONB column so nested evidence,
-- extraction, weather provenance, candidate zones, verification, notices and
-- timeline entries are not silently flattened or discarded.

create table if not exists public.kinetic_cases (
  id text primary key,
  title text not null,
  status text not null check (status in ('new', 'verified', 'notice drafted', 'approved')),
  latitude double precision not null check (latitude between 26 and 27),
  longitude double precision not null check (longitude between 86 and 88),
  observed_at timestamptz not null,
  created_at timestamptz not null default now(),
  is_demo boolean not null default false,
  record jsonb not null check (jsonb_typeof(record) = 'object')
);

create index if not exists kinetic_cases_created_at_idx
  on public.kinetic_cases (created_at desc);

create index if not exists kinetic_cases_status_idx
  on public.kinetic_cases (status);

create index if not exists kinetic_cases_observed_at_idx
  on public.kinetic_cases (observed_at desc);

create index if not exists kinetic_cases_demo_idx
  on public.kinetic_cases (is_demo);

create index if not exists kinetic_cases_record_gin_idx
  on public.kinetic_cases using gin (record jsonb_path_ops);

alter table public.kinetic_cases enable row level security;

-- The application accesses this table only from server-side Route Handlers
-- with SUPABASE_SERVICE_ROLE_KEY. Do not add anon/authenticated read policies.
revoke all on table public.kinetic_cases from anon, authenticated;
grant all on table public.kinetic_cases to service_role;
