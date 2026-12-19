-- Extend the existing case status constraint without deleting or rewriting records.
alter table public.kinetic_cases
  drop constraint if exists kinetic_cases_status_check;

alter table public.kinetic_cases
  add constraint kinetic_cases_status_check
  check (status in ('new', 'verified', 'notice drafted', 'approved', 'rejected'));
