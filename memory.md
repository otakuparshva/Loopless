# Loopless — Project Memory and Handover

**File:** `memory.md`  
**Status:** Initial Draft  
**Purpose:** Preserve essential project knowledge, current development progress, approved decisions, and handover instructions across conversations and development sessions.

---

## 1. Purpose

This document is the central handover file for Loopless.

It allows future AI agents and developers to understand:

- What Loopless is.
- What problem it solves.
- How the product is intended to work.
- Which requirements and decisions are approved.
- Which technical decisions remain unresolved.
- What has already been completed.
- What is currently being developed.
- What must happen next.
- Which issues or blockers need attention.

The objective is continuity.

A new development session must not behave as though the project is starting from zero.

## 2. Project Identity

**Project name:** Loopless

**Product category:** Modular AI-powered business automation platform.

**Core concept:**

Loopless enables users to discover, create, connect, and use specialized micro-agents. These agents collaborate through a unified orchestration system to automate business tasks and solve complex problems.

External developers can contribute their own agents, allowing the ecosystem to grow.

The concept is inspired by Frankenstein/Chimera: multiple specialized components working together as one coordinated system.

### What Loopless is not

- It is not a ChatGPT clone.
- It is not a Gemini clone.
- It is not primarily a coding assistant.
- It is not merely a chatbot with integrations.
- It is not a collection of disconnected automation tools.

## 3. Product Vision

A user should be able to describe the business outcome they want in natural language.

Loopless should then:

1. Understand the request.
2. Identify the intended outcome.
3. Ask clarification questions when necessary.
4. Create an execution plan.
5. Discover suitable existing agents.
6. Create specialized agents when necessary.
7. Identify required integrations and tools.
8. Request required permissions.
9. Execute the workflow.
10. Coordinate participating agents.
11. Verify the results.
12. Deliver the completed outcome.

The experience should be accessible to non-technical users without requiring them to understand the underlying technical implementation.

## 4. Target Users

The intended user groups include:

- Business owners.
- Finance professionals.
- Accounting professionals.
- Business analysts.
- Data analysts.
- Operations professionals.
- Sales professionals.
- Other business and commerce professionals.

The product must not assume that every user understands programming, AI models, APIs, or automation infrastructure.

## 5. Core Product Capabilities

The intended platform includes:

### Agent ecosystem

- Prebuilt agents.
- Dynamically created task-specific agents.
- Saved reusable custom agents.
- External developer-contributed agents.
- Agent discovery and selection.
- Duplicate-agent prevention.

### Orchestration

- Central orchestration.
- Specialist-agent collaboration.
- Task decomposition.
- Delegation.
- Execution monitoring.
- Result aggregation.
- Failure handling.
- Result verification.

### AI intelligence

- Natural-language understanding.
- Multiple AI providers and models.
- Intelligent model routing.
- Provider fallback.
- Cost and latency awareness.

### Integrations

- External tools.
- MCP connectivity.
- User-authorized API connections.
- Permission-controlled external actions.

### User control

- Action-level approvals.
- Workflow/session-level approvals.
- Trusted recurring workflows within user-defined boundaries.
- Monitoring.
- Pause and stop.
- Permission revocation.
- Execution history.

### Knowledge

- User-controlled memory.
- Task history.
- RAG.
- Authorized organization knowledge.
- Strict user and organization data separation.

## 6. Application Structure

### Browser application

The browser application is the primary Loopless workspace.

The intended interface includes:

- A simple AI-app experience.
- A task-creation sidebar.
- Natural-language task input.
- Task and execution visibility.
- Agent-related functionality.
- Dark mode.
- Light mode named Ashes World.
- A controllable developer theme.

### Desktop companion

A desktop companion is intended to support authorized interactions with:

- Local files.
- Local applications.
- Keyboard and mouse operations where explicitly permitted.

The expected installation experience is:

1. Download.
2. Install.
3. Sign in.
4. Connect required resources.

Normal installation should not require terminal commands or coding.

## 7. User Roles

The three defined roles are:

1. Regular user.
2. Admin.
3. Developer.

Important rules:

- Users cannot promote themselves to privileged roles.
- Admin access must be protected.
- Developer access must be protected.
- User and organization data must remain isolated.
- Exact role permissions must follow approved architecture and security decisions.

## 8. Supported Files and Languages

### Intended file categories

- CSV.
- TXT.
- Markdown.
- JSON.
- PDF.
- Images.
- Audio.

### Intended language support

- English.
- Hindi.
- German.
- French.
- Spanish.
- Kannada.
- Other suitable languages.

Chinese and Arabic were excluded from the earlier stated language preference.

The final language list and implementation order remain to be decided.

## 9. Design Identity

The intended visual direction:

- Subtle Frankenstein/Chimera inspiration.
- Low-poly, full-body 3D creatures.
- Dark mode.
- Ashes World light mode.
- Controllable developer theme.
- Simple, usable AI workspace.

Design rules:

- Avoid generic AI-generated interfaces.
- Avoid unnecessary gradients, glassmorphism, decorative cards, and floating elements.
- Avoid repetitive SaaS layouts without a reason.
- Maintain clear visual hierarchy.
- Use consistent spacing and typography.
- Ensure responsive behaviour.
- Make all controls functional.
- Follow accessibility requirements.
- Do not use Google Fonts as the default font-loading approach.

Refer to `design system.md` for detailed requirements.

## 10. Security and Privacy

Security must be built into every development phase.

Important requirements include:

- Secure authentication.
- Server-side authorization.
- Role protection.
- Object-level access control.
- User and organization data isolation.
- Secret and API-key protection.
- Secure file uploads.
- Input validation.
- XSS and injection prevention.
- Rate limiting.
- Secure API endpoints.
- Appropriate CORS and security headers.
- Secure database configuration.
- Password hashing.
- Dependency vulnerability checks.
- Git secret scanning.
- Logging without unnecessary sensitive data.
- Consent and privacy controls.
- Prompt-injection protection.
- Agent permission boundaries.

Applicable legal requirements must be assessed for India, Europe, and other intended markets.

Refer to `security.md` for the complete security requirements and threat model.

## 11. Development Tools and Constraints

The intended development workflow includes:

- Kiro.
- Kiro Crew.
- Kiro CLI.
- Figma.
- Antigravity.

Kiro Crew and Kiro CLI may be used together.

These are development tools, not Loopless runtime agents.

Important constraints:

- Documentation first.
- No implementation before the relevant specifications are reviewed.
- Avoid unnecessary infrastructure.
- Docker and Kubernetes are not default requirements.
- Do not build fake functionality.
- Prefer practical implementation over unnecessary complexity.
- Keep infrastructure costs controlled.

## 12. Documentation Authority

The following documents define the project.

| Document | Responsibility |
|---|---|
| `PRD.md` | Product requirements and scope |
| `rules.md` | Project-wide development rules |
| `deployment.md` | Production deployment and operations |
| `testing.md` | Testing strategy and acceptance |
| `DECISIONS.md` | Approved decisions and decision history |
| `phases.md` | Controlled development sequence |
| `memory.md` | Project knowledge and handover |
| `agent.md` | AI development agent instructions |
| `design system.md` | Visual and interaction standards |
| `architecture.md` | Technical architecture |
| `security.md` | Security requirements and threat model |

### Document authority rules

- `PRD.md` defines what the product must achieve.
- `rules.md` defines how development must be conducted.
- `DECISIONS.md` records approved decisions.
- `phases.md` defines development order.
- Technical documents define their respective implementation requirements.
- This document summarizes project context and progress; it does not override approved source documents.

If two documents conflict, do not silently choose one. Identify the conflict and resolve it through the decision process.

## 13. Current Documentation Progress

The documentation preparation sequence is:

| Document | Status |
|---|---|
| `PRD.md` | Created |
| `rules.md` | Created |
| `deployment.md` | Drafted |
| `testing.md` | Drafted |
| `DECISIONS.md` | Drafted |
| `phases.md` | Drafted |
| `memory.md` | Initial draft |

The following additional documents are part of the required project documentation:

| Document | Status |
|---|---|
| `agent.md` | Pending review/creation |
| `design system.md` | Pending review/creation |
| `architecture.md` | Pending review/creation |
| `security.md` | Pending review/creation |

**Important:** A document being drafted does not mean it has been fully reviewed or approved. Verify the actual files and their latest versions before relying on them.

## 14. Current Development Progress

**Current stage:** Documentation preparation.

**Implementation status:** Do not assume that application implementation has started.

**Current active development phase:** Phase 0 — Project Preparation.

The phase sequence is defined in `phases.md`.

Do not advance to Phase 1 until Phase 0 acceptance criteria have been satisfied.

### Latest Session (2026-12-02): Phase 1 implementation

**Active phase:** Phase 0 In Progress. Phase 1 is implemented locally and marked Blocked, because its database acceptance criterion cannot be verified without a Supabase project.

**Approved decisions recorded:** D-044 to D-050 in `decision.md` (Next.js and TypeScript, Supabase, Vercel, GitHub Actions, personal tenant per user, no AI provider available).

**Completed and verified locally (Node 22.21.1):**
- Next.js 16 and TypeScript application in the repository root. Dependencies: next, react, react-dom, @supabase/supabase-js, server-only. Dev: typescript 5.9, eslint 9, eslint-config-next and type packages.
- Environment validation (`src/lib/env-schema.ts`, `env.server.ts`), `.env.example`, and a `.gitignore` that excludes env files.
- Structured JSON logger with redaction, a safe error type, the readiness endpoint `GET /api/health`, a home-page status panel that calls it, error and not-found pages, and baseline security headers.
- A server-only Supabase client (service role, 5 s timeout) and the first migration `supabase/migrations/20261202000000_foundation_system_status.sql` (not applied).
- One directory per backend module from `architecture.md` section 4, each containing only a README.
- Scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `check:secrets`, `check`. In-repo secret scanner `scripts/check-secrets.mjs`.
- CI workflow `.github/workflows/ci.yml` (lint, typecheck, test, secret scan, `npm audit --audit-level=high`, build).
- Results: 23 of 23 unit tests pass. Typecheck, lint and secret scan are clean. `npm audit` found 0 vulnerabilities. The production build succeeds. With no environment configured, `GET /api/health` returns 503 with `config: error, database: not_configured`, as designed.

- Pushed to `origin/main` as commit 2202b8e. GitHub Actions CI run 46840951536 completed with conclusion `success`.
- `design system.md` is now in the repository (owner commit 14f8048).

**Not verified or not done:**
- No Supabase project is connected: no `.env.local`, no MCP configuration, no Supabase or Vercel CLI. The database probe has never run against a real database.
- The migration has not been applied (it needs a Supabase project and owner approval).
- `kiro-cli` and `gh` are not on PATH. Kiro Crew is installed but was not used.
- Content-Security-Policy and Strict-Transport-Security are deliberately not set yet (see `next.config.ts`). No rate limiting exists yet.

**Known document gaps (unchanged):** the consent, audit, notification and usage modules have no owning phase in `phase.md`. Several documents describe `agent.md` as instructions for development agents, but it contains the runtime agent specification.

**Next action:** The owner creates `.env.local` with a development Supabase project's URL and service-role key, and approves applying the first migration. Then re-run Phase 1 acceptance (`GET /api/health` must return 200) and request approval to start Phase 2.

### Latest Session (2026-12-02, later): application build and final audit

**What exists now (code complete, not yet run against a live Supabase project):**
- Sign-up, sign-in, sign-out, password reset, email confirmation, authenticator-app MFA, personal tenant per user, platform roles (admin requires MFA; admin is never granted by the app).
- App shell with sidebar, task composer, live task page (plan review and approval, STOP, pause, resume, results, Markdown report download, activity log), task history, agent catalogue, custom agents with duplicate detection, workflows, files, settings (theme, optional memory, MFA, connection status), administration.
- Four deterministic prebuilt agents: spreadsheet summary, period comparison, document overview, JSON inspector. No AI provider is connected (D-050); suggestions are word matching and are labelled as not AI.
- Orchestrator: one step per call, STOP re-checked after claiming, late results rejected atomically in the database, abandoned steps failed visibly, step budget, rate limits, audit log.
- Five migrations with row-level security on every table.

**Verified in this session:**
- 73 of 73 unit tests, typecheck, lint, production build, `npm audit` (0 vulnerabilities), secret scan.
- All migrations executed on PostgreSQL 17 (PGlite, outside the repository) with Supabase stand-ins: 54 of 54 checks, including tenant isolation and STOP functions.
- HTTP checks on the production build: auth redirects, 404, CSRF refusal, security headers, open-redirect refusal, no-store on auth cookie responses.
- WCAG contrast for both themes: 32 of 32 pairs pass.
- Headless Chrome screenshots of public pages at 500, 820 and 1440 px. Chrome cannot render narrower than 500 px on this machine.

**Bugs found and fixed:** browser users could call server-only database functions (critical, Supabase default grants); a task could complete while its last step was running; open redirect in `/auth/confirm`; email links built from request headers (now `APP_URL`); non-atomic approval; foreign workflow IDs accepted; expired sessions shown as errors instead of redirecting; multi-file uploads exceeding the request limit; spoofable or global rate-limit keys; missing cache headers on auth cookie responses; ignored database write errors; archived agent names blocking new ones; missing files silently skipped; `/auth/confirm` returning 500; accessibility labels and focus handling; centred auth layout fragility.

**Not verified (needs the owner):** anything that needs a live Supabase project (sign-in, uploads to Storage, real task runs, MFA), deployment to Vercel, CI for this commit.

**Next action:** owner creates a development Supabase project, fills `.env.local`, applies the five migrations in order, and grants the first admin with SQL. Then run the app and test the signed-in flows end to end.

### Latest Session (2026-12-02, evening): new design, installable app, Local Kiro

**Done:**
- New design from the owner's mock-ups: dark "Living Halloween World" and light "Ashes World", orange accent, icon sidebar, top bar with page name, connection status, install button and world switch, pixel-art characters. Decorative scenes, mini-games and integrations in the mock-ups that have no real function were not copied.
- Guest workspace on `/`; Google sign-in button (needs the owner to configure Google in Supabase).
- Installable app (D-053): manifest, icons, service worker, offline page, update banner.
- Local Kiro (D-054 to D-057): migration `20261202000500_desktop_companion.sql`, companion API routes, `/kiro` page, live job page with STOP, companion program in `public/companion/`.

**Verified:** 104 of 104 unit tests, typecheck, lint, production build; 55 of 55 existing and 39 of 39 new database checks on PGlite; 17 of 19 HTTP smoke checks on the production build. The 2 failures are the companion endpoints answering "temporarily unavailable" because the new migration was not yet applied to the live Supabase project.

**Not verified:** a real `kiro-cli acp` run (Kiro CLI is not installed on this machine); the exact V3 permission-request fields; Ashes World and phone screenshots.

**Owner actions:** apply the companion migration in Supabase; rotate the leaked secret key; turn off Vercel Authentication for the production site; add the production URL to Supabase Auth URL settings; configure Google sign-in.

## 15. Unresolved Technical Decisions

The following items remain unresolved unless a newer approved entry exists in `DECISIONS.md`.

- Frontend technology.
- Backend technology.
- Database provider and technology.
- File storage provider.
- Hosting provider.
- Local versus cloud processing boundaries.
- AI providers and model selection.
- Model-routing implementation.
- Authentication provider.
- Exact role-permission matrix.
- Desktop companion technology.
- External agent submission and review process.
- Monitoring and logging tools.
- CI/CD platform.
- Backup and recovery targets.
- Final browser support.
- Performance and scalability targets.
- Pricing and monetization.
- Marketplace policies.

Do not invent answers to these questions.

Technical implementation choices may be recommended where appropriate, but significant decisions must be recorded and approved.

## 16. Instructions for Every New Chat or Development Session

Before doing any work:

1. Read this `memory.md`.
2. Read `PRD.md`.
3. Read `rules.md`.
4. Read `DECISIONS.md`.
5. Read `phases.md`.
6. Read the technical document relevant to the requested task.
7. Inspect the actual project files and repository state when available.
8. Identify the active phase and latest verified progress.

Then:

- Continue from the existing project state.
- Do not repeat completed work.
- Do not assume previous code or files exist without verification.
- Do not invent decisions.
- Do not skip dependencies.
- Follow the active phase.
- Work only on the requested scope.
- Test changes.
- Update documentation where necessary.
- Preserve the user's approved requirements.

If important context is missing, identify the missing information instead of guessing.

## 17. Handover Update Procedure

At the end of every meaningful development session, update this document.

Record:

### Session information

- Date.
- Development phase.
- Main task.

### Completed work

- Files created.
- Files modified.
- Features implemented.
- Tests completed.
- Verified results.

### Remaining work

- Incomplete tasks.
- Known defects.
- Blockers.
- Pending approvals.

### Decisions

- New approved decisions.
- Proposed decisions.
- Rejected decisions.
- Changes to existing decisions.

### Next action

State the exact next task.

The next task must be small enough to begin without reconstructing the entire conversation.

## 18. Handover Template

Use this template when updating project memory.

### Latest Session

**Date:** TBD

**Active Phase:** Phase 0 — Project Preparation

**Main Objective:** Documentation preparation and review.

### Completed

- [ ] Verify all required project documents.
- [ ] Resolve document inconsistencies.
- [ ] Confirm approved decisions.
- [ ] Verify Phase 0 acceptance criteria.

### In Progress

- Documentation review.

### Blockers

- Technical decisions not yet finalized.
- Remaining required documents need review or creation.

### New Decisions

No new decisions unless explicitly recorded in `DECISIONS.md`.

### Next Action

Verify the complete documentation set, resolve outstanding inconsistencies, and complete Phase 0 before starting technical implementation.

## 19. Final Rule

**Loopless must be developed from approved requirements, not assumptions.**

Every future conversation, AI agent, and developer must preserve the project's established direction.

Do not turn Loopless into a generic chatbot, coding assistant, or unrelated automation product.

Do not sacrifice the user's product vision for unnecessary technical complexity or superficial demonstrations.

Build the actual product, verify its functionality, document important changes, and maintain continuity between every development session.

---

**End of memory.md**