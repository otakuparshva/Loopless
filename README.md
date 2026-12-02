# Loopless

**Live site: [loopless-otakuparshvas-projects.vercel.app](https://loopless-otakuparshvas-projects.vercel.app)**

Delegate business tasks to a team of agents, with your approval at every step. Loopless can be
installed as an app from Chrome or Edge (use **Install app** in the top bar).

- Built-in agents run on the Loopless server: spreadsheet summary, period comparison, document
  overview and JSON inspector.
- **Local Kiro** (optional): hand free-form work to Kiro CLI running on your own computer, with
  your own Kiro account. You approve every job on your computer before it starts. Loopless uses
  no hosted AI service.

Product, architecture, security and process requirements are in the project documents in this
repository. Start with `memory.md`, `rules.md` and `phase.md`.

## Stack (approved)

Next.js and TypeScript, Supabase (PostgreSQL, Auth, private Storage), Vercel for hosting,
GitHub Actions for CI.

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

The service worker for the installable app is only registered in production builds
(`npm run build` then `npm start`).

## Local Kiro companion

The companion is one file, `public/companion/loopless-companion.mjs`, served at
`/companion/loopless-companion.mjs`. It needs Node.js 22+ and Kiro CLI, and it opens no network
port. Setup steps are on the **Local Kiro** page in the app. Design and security rules:
`feasibility-pwa-kiro.md` and decisions D-053 to D-057 in `decision.md`.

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
- `src/components/` shared interface pieces (app shell, icons, pixel characters, install and status).
- `src/lib/` shared server and client utilities (configuration, logging, errors, Supabase client).
  Files ending in `.server.ts` are server-only.
- `src/modules/` the backend modules from `architecture.md` section 4.
- `supabase/` database migrations. See `supabase/README.md`.
- `public/` static files, including the service worker and the Local Kiro companion.
- `scripts/` repository tooling.
- `.github/workflows/` CI.
