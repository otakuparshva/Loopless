# Loopless — Decision Register

**File:** `DECISIONS.md`  
**Status:** Initial Draft  
**Purpose:** Record approved product, design, architecture, security, and development decisions to prevent contradictions and undocumented changes.

---

## 1. Purpose

This document is the central record of decisions made during Loopless development.

It exists to:

- Preserve decisions across development sessions.
- Prevent contradictory implementations.
- Distinguish approved decisions from suggestions.
- Record why important decisions were made.
- Track unresolved questions.
- Provide a reliable reference for future AI agents and developers.
- Ensure changes to established decisions are deliberate and documented.

This document must be updated whenever an important decision is approved or changed.

## 2. Decision Status

Every decision must have one of these statuses:

| Status | Meaning |
|---|---|
| Proposed | Suggested but not approved |
| Approved | Explicitly accepted and authoritative |
| Rejected | Considered and not accepted |
| Superseded | Replaced by a newer decision |
| TBD | Not yet decided |

**Important:** A proposal must never be treated as an approved decision.

Technical recommendations made during planning must remain proposals until approved.

## 3. Product Identity and Vision

### D-001 — Product Name

**Decision:** The project is named Loopless.

**Status:** Approved

### D-002 — Product Category

**Decision:** Loopless is a modular AI-powered business automation platform.

It is not intended to be a ChatGPT/Gemini clone or primarily a coding assistant.

**Status:** Approved

### D-003 — Core Product Concept

**Decision:** Loopless is built around specialized micro-agents that can be discovered, created, connected, and orchestrated to complete business tasks.

External developers can contribute agents to expand the ecosystem.

**Status:** Approved

### D-004 — Product Experience

**Decision:** Users should describe the outcome they want in natural language rather than needing to understand the underlying technical implementation.

Loopless should understand the request, plan the work, select or create suitable agents, connect required tools, obtain necessary permissions, execute, verify, and deliver results.

**Status:** Approved

## 4. Users and Roles

### D-005 — Primary User Groups

**Decision:** The platform must serve non-technical business and commerce professionals, including:

- Business owners.
- Finance professionals.
- Accounting professionals.
- Business analysts.
- Data analysts.
- Operations professionals.
- Sales professionals.

**Status:** Approved

### D-006 — User Roles

**Decision:** Loopless has three defined user roles:

1. Regular user.
2. Admin.
3. Developer.

**Status:** Approved

**Open detail:** Exact permissions and privilege boundaries for each role must be finalized in the architecture and security documents.

### D-007 — Role Escalation

**Decision:** Users must not be able to promote themselves to admin or developer roles through normal registration or client-side manipulation.

**Status:** Approved

## 5. Agent Ecosystem

### D-008 — Agent Types

**Decision:** Loopless supports:

- Prebuilt agents.
- Dynamically created task-specific agents.
- Saved reusable custom agents.
- Agents contributed by external developers.

**Status:** Approved

### D-009 — Agent Reuse

**Decision:** Loopless should reuse or adapt an appropriate existing agent instead of unnecessarily creating duplicate agents.

**Status:** Approved

### D-010 — Agent Orchestration

**Decision:** Use a hybrid orchestration concept:

- A central orchestrator coordinates the overall task.
- Specialist agents perform delegated work.
- Agents may collaborate where appropriate.
- The orchestration process remains subject to user permissions and system controls.

**Status:** Approved

### D-011 — Agent Autonomy

**Decision:** Agents may operate within explicitly approved boundaries.

They must ask for clarification when instructions are ambiguous and request additional permission when an action exceeds approved boundaries.

**Status:** Approved

### D-012 — External Developer Contributions

**Decision:** External developers can contribute agents to the Loopless ecosystem.

**Status:** Approved

**Open detail:** Submission, review, verification, publication, ownership, and marketplace policies remain TBD.

## 6. User Permissions and Control

### D-013 — User Control

**Decision:** Users must be able to monitor agent activity and control execution.

The platform must support appropriate mechanisms to:

- Approve or reject sensitive actions.
- Pause execution.
- Stop execution.
- Revoke permissions.
- Review execution history.

**Status:** Approved

### D-014 — Permission Models

**Decision:** Permission configuration must support:

- Per-action approval.
- Per-workflow or session approval.
- Trusted recurring workflows within user-defined boundaries.

**Status:** Approved

### D-015 — No Hidden Operations

**Decision:** Agents must not secretly perform actions or access resources beyond granted permissions.

**Status:** Approved

## 7. AI and Model Routing

### D-016 — Multi-Model Support

**Decision:** Loopless should support multiple AI providers and models rather than depending entirely on one provider.

**Status:** Approved

### D-017 — Intelligent Model Routing

**Decision:** Model selection should consider:

- Task complexity.
- Accuracy and reasoning requirements.
- Cost.
- Speed and latency.
- Provider availability.
- Fallback availability.

**Status:** Approved

**Open detail:** Exact providers, models, routing algorithms, and fallback priorities remain TBD.

## 8. Data, Memory, and File Handling

### D-018 — Knowledge Approach

**Decision:** The intended knowledge model combines:

- User-controlled memory.
- Retrieval-augmented generation (RAG).
- Task history.
- Organization knowledge where authorized.

**Status:** Approved

### D-019 — Data Isolation

**Decision:** User and organization information must remain isolated.

Agents must only receive information they are authorized to access.

**Status:** Approved

### D-020 — Optional Memory

**Decision:** Disabling optional memory must not silently disable task history or separately authorized retrieval.

**Status:** Approved

### D-021 — Supported File Categories

**Decision:** The intended input categories include:

- CSV.
- TXT.
- Markdown.
- JSON.
- PDF.
- Images.
- Audio.

**Status:** Approved

**Open detail:** File size limits, specific MIME types, processing methods, retention, and storage technology remain TBD.

## 9. Language Support

### D-022 — Multilingual Direction

**Decision:** Loopless should support multiple languages, including:

- English.
- Hindi.
- German.
- French.
- Spanish.
- Kannada.
- Other suitable languages.

Chinese and Arabic were excluded from the earlier stated language preference.

**Status:** Approved

**Open detail:** Final supported-language list, translation strategy, and rollout order remain TBD.

## 10. Application Experience and Design

### D-023 — Primary Workspace

**Decision:** The browser application is the primary Loopless workspace.

**Status:** Approved

### D-024 — Desktop Companion

**Decision:** A desktop companion is intended to support approved local file and computer interactions, including keyboard and mouse operations where explicitly permitted.

**Status:** Approved

### D-025 — Simple Desktop Installation

**Decision:** The intended installation experience is:

1. Download.
2. Install.
3. Sign in.
4. Connect required resources.

Users should not need terminal commands or coding to complete normal installation.

**Status:** Approved

### D-026 — Interface Direction

**Decision:** The application should feel like a simple AI workspace with a task-creation sidebar, rather than a corporate landing page.

**Status:** Approved

### D-027 — Visual Identity

**Decision:** The visual direction uses a subtle Frankenstein/Chimera-inspired identity.

The intended visual language includes low-poly, full-body 3D creatures.

**Status:** Approved

### D-028 — Themes

**Decision:** The intended themes include:

- Dark mode.
- Light mode named Ashes World.
- A controllable developer theme.

**Status:** Approved

### D-029 — Design Quality

**Decision:** Avoid generic AI-generated interface patterns and unnecessary visual decoration.

The design must prioritize usability, accessibility, consistency, purposeful hierarchy, and functional controls.

**Status:** Approved

### D-030 — Font Privacy Preference

**Decision:** Do not use Google Fonts as the default font-loading approach.

Prefer locally hosted fonts or another privacy-conscious approach.

**Status:** Approved

## 11. Development and Engineering

### D-031 — Documentation First

**Decision:** Project documentation must be established and reviewed before implementation begins.

**Status:** Approved

### D-032 — Development Tools

**Decision:** Kiro, Figma, and Antigravity are part of the intended development workflow.

Kiro Crew and Kiro CLI may be used together for development work.

These development tools must not be confused with Loopless's own runtime agents.

**Status:** Approved

### D-033 — Infrastructure Complexity

**Decision:** Do not introduce Docker or Kubernetes as default requirements.

Use infrastructure proportionate to actual application needs.

**Status:** Approved

### D-034 — Real Functionality

**Decision:** Do not present mock functionality, placeholder interactions, or simulated results as completed product capabilities.

**Status:** Approved

## 12. Security, Privacy, and Legal Direction

### D-035 — Security-First Development

**Decision:** Security must be considered throughout development rather than added only before launch.

**Status:** Approved

### D-036 — Access Control

**Decision:** Protected resources and operations must enforce authorization server-side.

**Status:** Approved

### D-037 — User Data Protection

**Decision:** User data, credentials, uploaded files, and execution information must be protected from unauthorized access.

**Status:** Approved

### D-038 — Consent and Privacy

**Decision:** Privacy and consent controls must be clear, meaningful, and purpose-specific where required.

Optional purposes must not be silently enabled.

**Status:** Approved

### D-039 — Legal Scope

**Decision:** The project must consider applicable Indian, European, and international privacy, cybersecurity, consumer-protection, accessibility, intellectual-property, and other relevant legal requirements.

**Status:** Approved

**Important:** Actual legal applicability must be assessed against the product's markets, users, data, and operations. No assumption of universal applicability is permitted.

## 13. Deployment and Testing

### D-040 — Separate Environments

**Decision:** Development, testing/staging, and production must be separated.

**Status:** Approved

### D-041 — Controlled Releases

**Decision:** Production deployments must include testing, verification, and a recovery or rollback strategy.

**Status:** Approved

### D-042 — Testing Requirement

**Decision:** Feature completion must be supported by functional verification, not just interface implementation.

**Status:** Approved

### D-043 — Production Security Review

**Decision:** A security review is required before the first public production release.

**Status:** Approved

## 13a. Technology and Tenancy Decisions (approved by the project owner, 2026-12-02)

### D-044 — Frontend and Backend Technology

**Decision:** Next.js with TypeScript, built as one modular full-stack application.

**Resolves:** U-002. **Status:** Approved

### D-045 — Database and File Storage

**Decision:** Supabase PostgreSQL is the database. Supabase private Storage holds user files.

**Resolves:** U-003, U-004. **Status:** Approved

**Open detail:** Supabase project region and data residency are not yet decided.

### D-046 — Authentication Provider

**Decision:** Supabase Auth is the authentication provider.

**Resolves:** U-010 (provider only). **Status:** Approved

**Open detail:** Login methods, MFA policy, the email delivery service, and the final role-permission matrix (U-008) remain TBD.

### D-047 — Deployment Target

**Decision:** Vercel is the deployment target.

**Resolves:** U-001 (application hosting only). **Status:** Approved

**Open detail:** Plan tiers and production readiness of the chosen plans are not decided. No deployment has been made.

### D-048 — CI/CD

**Decision:** GitHub Actions on the existing GitHub repository runs the CI checks.

**Resolves:** U-015 (CI). **Status:** Approved

**Open detail:** Release approval and production deployment automation remain TBD.

### D-049 — Initial Tenancy Model

**Decision:** Every user has a personal tenant. Organisation sharing is deferred and is not part of the first release.

**Status:** Approved

### D-051 — Supabase Session Library

**Decision:** Use `@supabase/ssr`, Supabase's official package for keeping Auth sessions in HttpOnly cookies with Next.js. It is part of the approved Supabase Auth stack (D-046).

**Status:** Approved (development decision recorded 2026-12-02)

### D-052 — Provisional File Limit

**Decision:** Uploads are limited to CSV, TXT, Markdown and JSON, at most 4 MB each and 20 files per task, to stay below Vercel's request body limit. PDF, images and audio are rejected until they can be processed.

**Status:** Proposed. U-012 remains open for the final limits and retention periods.

### D-050 — AI Runtime Availability

**Decision:** No external AI provider or API key is available. Loopless is built with a provider abstraction and no simulated AI responses. No AI provider, subscription or paid service may be added without the project owner's approval.

**Status:** Approved

**Open detail:** U-006 and U-007 remain TBD.

### D-053 — Installable Application (PWA)

**Decision:** Loopless is installable as a Progressive Web App: web manifest, generated icons, a hand-written service worker, an offline page, an update prompt and a connection indicator. No new dependency. The service worker caches only versioned build files, icons and the offline page; signed-in pages, API responses, auth and files are never cached. Offline, only the offline page is available.

**Status:** Approved by the project owner, 2026-12-02. Detail: `feasibility-pwa-kiro.md`.

### D-054 — Desktop Companion Connection (resolves U-018 for version 1)

**Decision:** The companion is a single Node.js file using only built-in modules (`public/companion/loopless-companion.mjs`, Node 22+). It connects outbound to Loopless over HTTPS and opens no network port. Pairing uses a one-time 8-character code (10 minutes) exchanged for a revocable device token; only token hashes are stored. Requests carrying an Origin header are refused. At most 5 active computers per user. A native desktop window (Electron, Tauri) needs separate approval.

**Status:** Approved by the project owner, 2026-12-02.

### D-055 — Local Kiro CLI as the Only AI Runtime

**Decision:** Free-form AI work runs only through each user's own Kiro CLI on their own computer, through its documented Agent Client Protocol (`kiro-cli acp --agent-engine=v3`). No hosted AI API, no Kiro API key, no Kiro Crew in version 1. Loopless and the companion never read or transmit Kiro credentials. One person's Kiro account never runs another person's jobs. D-050 remains true for hosted providers.

**Status:** Approved by the project owner, 2026-12-02.

### D-056 — Local Permission Rules

**Decision:** The companion asks the user in its own window before each job, without which nothing runs (no interactive window means "declined"). Kiro works in a per-job folder containing only the attached files. Commands, web access and mode changes are always refused; reads are allowed only inside the folder; edits only inside the folder and only when the user allowed edits for that job; deletes, moves and unknown actions are asked about one by one. "Always allow" options are never chosen. STOP sends `session/cancel`, then ends Kiro after 10 seconds. Limitation: if a user has configured Kiro itself to trust tools automatically, Kiro may not ask the companion.

**Status:** Approved by the project owner, 2026-12-02.

### D-057 — Kiro Setup Exception to Terminal-Free Installation

**Decision:** Installing and signing in to Kiro CLI, and running the companion, use a terminal. This is an approved, optional exception to D-025; the rest of Loopless needs no terminal. The project owner confirms Kiro / AWS terms before a public launch of the Kiro feature.

**Status:** Approved by the project owner, 2026-12-02.

## 14. Unresolved Decisions

The following decisions must not be invented or silently finalized.

| ID | Decision area | Status |
|---|---|---|
| U-001 | Final hosting provider | Application hosting approved (D-047); plan tier TBD |
| U-002 | Frontend and backend technology | Approved (D-044) |
| U-003 | Database technology | Approved (D-045) |
| U-004 | File storage provider | Approved (D-045) |
| U-005 | Local versus cloud processing boundaries | TBD |
| U-006 | AI providers and model list | TBD |
| U-007 | Exact model-routing strategy | TBD |
| U-008 | Final role-permission matrix | TBD |
| U-009 | External agent publication and review process | TBD |
| U-010 | Authentication provider and methods | Provider approved (D-046); methods TBD |
| U-011 | Final supported language list | TBD |
| U-012 | File limits and retention periods | TBD |
| U-013 | Monitoring and logging tools | TBD |
| U-014 | Backup and recovery targets | TBD |
| U-015 | CI/CD platform | CI approved (D-048); release process TBD |
| U-016 | Browser support matrix | TBD |
| U-017 | Performance and scalability targets | TBD |
| U-018 | Desktop companion technology | Version 1 approved (D-054); native desktop window TBD |
| U-019 | Pricing and monetization | TBD |
| U-020 | Marketplace policies | TBD |

## 15. Decision Change Procedure

When an existing decision needs to change:

1. Identify the existing decision ID.
2. Explain why the change is necessary.
3. Record the proposed replacement.
4. Evaluate the impact on related documents and implementation.
5. Obtain approval from the authorized decision-maker.
6. Mark the old decision as superseded.
7. Record the replacement decision with a new ID.
8. Update affected project documents.
9. Ensure future development sessions use the new decision.

Never silently overwrite an approved decision.

## 16. Instructions for Future AI Agents and Developers

Before starting work:

1. Read `PRD.md`.
2. Read `rules.md`.
3. Read this `DECISIONS.md`.
4. Read the relevant technical and design documents.
5. Check whether relevant decisions are approved, proposed, rejected, or TBD.

Rules:

- Approved decisions are authoritative.
- Proposed decisions are not approved requirements.
- Rejected decisions must not be reintroduced without reconsideration.
- Superseded decisions must not be followed.
- TBD items must remain unresolved until approved.
- Do not invent missing requirements.
- Do not contradict approved decisions.
- If a new decision is required, explain the options and request approval when it materially affects product scope or user intent.
- Update this document whenever a significant decision is approved.

## 17. Document Relationships

| Document | Responsibility |
|---|---|
| `PRD.md` | What Loopless must achieve |
| `rules.md` | Rules governing development |
| `deployment.md` | How Loopless reaches and operates in production |
| `testing.md` | How Loopless functionality and quality are verified |
| `DECISIONS.md` | What has been approved and why |
| `phases.md` | When and in what order requirements are implemented |
| `memory.md` | How project knowledge is handed over between sessions |
| `agent.md` | Instructions for AI development agents |
| `design system.md` | Visual and interaction standards |
| `architecture.md` | Technical system structure |
| `security.md` | Security requirements and threat model |

---

**End of DECISIONS.md**