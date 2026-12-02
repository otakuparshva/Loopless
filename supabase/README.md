# Supabase

Database structure for Loopless lives here as versioned SQL migrations in
`supabase/migrations/`.

## Rules

- Every schema change is a new file named `<UTC timestamp>_<description>.sql`.
- Never edit a migration that has been applied to any shared environment. Add a new one.
- Migrations are reviewed before they run (`deployment.md` section 5).
- Prefer additive, backward-compatible changes. Reverting application code does not revert
  the database, so a destructive change needs a recovery plan first.
- Every table that holds user or tenant data must enable row-level security and have tested
  policies (`security.md` section 11). RLS supplements server-side authorisation. It does not
  replace it.
- Use separate Supabase projects for development, staging and production (decision D-040).
  Apply to staging first, then production after approval.

## Migrations

Apply in filename order.

| File | Purpose |
|---|---|
| `20261202000000_foundation_system_status.sql` | `system_status` table used by the readiness check. |
| `20261202000100_identity_tenancy.sql` | Personal tenants, memberships, profiles, platform roles, sign-up trigger, RLS helpers. |
| `20261202000200_agents_tasks.sql` | Agents, workflows, files, tasks, steps, events, approvals, audit, usage, memory, rate limits, private `user-files` bucket. |
| `20261202000300_seed_prebuilt_agents.sql` | The four prebuilt agents. |
| `20261202000400_execution_functions.sql` | Atomic `save_step_outcome`, `request_task_stop` and `decide_plan`. Server-only. |

## Access model

- Browser users can read only rows of their own tenant. They can directly insert only workflows
  and memory notes, and change only their display name, theme and memory setting.
- Task state, steps, approvals, files, audit and usage are written only by the server with the
  service role, after it has checked the user's access with the user's own session.
- Admin rights are never granted by the application. Grant the first admin in the SQL editor:
  `insert into public.platform_roles (user_id, role) values ('<auth user id>', 'admin');`

## Status

**Not applied to any Supabase project yet.** No Supabase project is connected to this repository.

The migrations have been executed in order on PostgreSQL 17 (PGlite) with minimal stand-ins for
Supabase's `auth` and `storage` schemas and Supabase's default privileges. That run passed 54
checks: all migrations apply, the sign-up trigger creates a personal tenant, row-level security
blocks cross-tenant reads and writes, browser roles cannot call server-only functions, STOP
rejects late results, and plan approval is atomic. The real Supabase environment can still
differ in details, so verify after first application.

Important: Supabase grants EXECUTE on new public functions directly to `anon` and
`authenticated`. Every server-only function must revoke from those roles explicitly, not only
from `PUBLIC`.

Until the migrations are applied, sign-in is unavailable and `GET /api/health` reports the
database as a problem.

## After applying

1. In Supabase Auth settings, set the Site URL and add `<site>/auth/confirm` to the redirect URLs.
2. Configure a custom SMTP provider before inviting real users. The built-in email service is
   heavily rate limited and is meant for testing only.
