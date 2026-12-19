-- Durable submission rate limiting counters.
-- /api/analyze records one row per rate check against a salted hash of the
-- client address, so the sliding window (5 submissions per 60 seconds) is
-- shared across serverless instances instead of living in per-process memory.
-- Rows carry no IP address: only the salted hash ever leaves the process.

create table if not exists public.submission_rate_limits (
  id uuid primary key default gen_random_uuid(),
  client_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists submission_rate_limits_client_created_idx
  on public.submission_rate_limits (client_hash, created_at desc);

create index if not exists submission_rate_limits_created_at_idx
  on public.submission_rate_limits (created_at);

alter table public.submission_rate_limits enable row level security;

-- The application accesses this table only from server-side Route Handlers
-- with the server-only Supabase secret key. Do not add anon/authenticated
-- read or write policies.
revoke all on table public.submission_rate_limits from anon, authenticated;
grant all on table public.submission_rate_limits to service_role;
