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

## Current migrations

| File | Purpose |
|---|---|
| `20261202000000_foundation_system_status.sql` | `system_status` table used by the readiness check. |

## Applying migrations

Status: **not applied anywhere yet.** No Supabase project is connected to this repository and
the Supabase command-line tool is not installed in the development environment. Applying
migrations (for example with `supabase db push` after `supabase link`) is a manual step that
needs a project owner's credentials and approval. Until it is done, `GET /api/health` reports
the database check as a problem, which is the correct and honest result.
