-- Phase 1 foundation: system_status.
--
-- A small system table used by the readiness check (GET /api/health) to prove that
-- the application can really read from the database. It holds no user or tenant data.
--
-- Access: row-level security is enabled with no policies, and anon and authenticated
-- roles have no privileges, so only server-side code using the service-role key
-- can read it.

create table public.system_status (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

comment on table public.system_status is
  'Foundation table for readiness checks. Server-side access only. Contains no user data.';

alter table public.system_status enable row level security;

revoke all on table public.system_status from anon, authenticated;

insert into public.system_status (key, value)
values ('foundation_schema_version', '1');
