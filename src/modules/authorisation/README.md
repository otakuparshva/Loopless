# authorisation module

**Responsibility:** Role, tenant, object and action-level policy enforcement.

**Status:** Implemented, not yet verified against a live Supabase project

Row-level security in `supabase/migrations`. Services read with the user session before any privileged write. Administration requires the admin role and an MFA-verified session.
