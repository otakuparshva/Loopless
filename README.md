# Loopless

Modular AI-powered business automation platform. Product, architecture, security and
process requirements are in the project documents in this repository. Start with
`memory.md`, `rules.md` and `phase.md`.

**Current status:** Phase 1 (Technical Foundation). The task workspace does not exist yet.

## Stack (approved)

Next.js and TypeScript, Supabase (PostgreSQL, Auth, private Storage), Vercel as the deployment
target, GitHub Actions for CI.

## Local development

Requires Node.js 22.18 or newer.

```bash
npm install
cp .env.example .env.local   # then fill in values for a development Supabase project
npm run dev
```

On Windows PowerShell, use `npm.cmd` if script execution is disabled.

Never commit `.env.local` or any real credential. The app validates its environment at runtime
and the readiness endpoint `GET /api/health` reports configuration and database status.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests (Node's built-in test runner) |
| `npm run check:secrets` | Scan tracked files for committed secrets |
| `npm run check` | Lint, type check, tests and secret scan |

## Layout

- `src/app/` Next.js routes and pages.
- `src/lib/` shared server and client utilities (configuration, logging, errors, Supabase client).
  Files ending in `.server.ts` are server-only.
- `src/modules/` the backend modules from `architecture.md` section 4. Reserved, not yet implemented.
- `supabase/` database migrations. See `supabase/README.md`.
- `scripts/` repository tooling.
- `.github/workflows/` CI.
