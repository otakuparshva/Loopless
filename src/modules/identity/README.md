# identity module

**Responsibility:** Authentication, sessions, account lifecycle and device registration.

**Status:** Implemented, not yet verified against a live Supabase project

`auth.server.ts` (session checked with `getUser()`, tenant from membership, MFA level). Pages in `src/app/(auth)`. Session refresh in `src/proxy.ts`. Device registration is Phase 9.
