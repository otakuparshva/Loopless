# Loopless System Architecture

**Status:** Proposed architecture and implementation specification  
**Audience:** Product, engineering, platform, AI engineering, security and QA  
**Purpose:** Define a secure, deployable architecture for the Loopless browser application and desktop companion.

---

## 1. Architecture goals

Loopless is a business automation platform in which users describe outcomes and the system coordinates AI agents, integrations and local computer operations to produce verified deliverables.

The architecture must:
- Serve non-technical business users.
- Support a browser-first application and a separately installed desktop companion.
- Support prebuilt, dynamically created and saved custom agents.
- Prevent duplicate agent creation.
- Use a central orchestrator with supervised specialist collaboration.
- Route tasks across multiple approved AI models.
- Enforce permissions outside AI models.
- Protect user and organisation data with strict tenant isolation.
- Support user memory, RAG, task history and organisation knowledge as distinct data categories.
- Be deployable and operable in production without unnecessary infrastructure complexity.

## 2. High-level architecture

```text
Browser Application
  ├── Authentication / Session
  ├── Task Workspace / History / Settings
  └── Consent / Permission UI
          |
          v
Trusted Application API
  ├── Identity and Authorisation
  ├── Tenant and Policy Enforcement
  ├── Task API and State Machine
  ├── Consent and Audit Services
  ├── Usage / Budget Enforcement
  └── Integration and File APIs
          |
          v
Orchestration Layer
  ├── Planner and Task Decomposer
  ├── Agent Registry and Deduplication
  ├── Agent Scheduler
  ├── Permission and Approval Gate
  ├── Model Router
  ├── Tool / MCP Gateway
  ├── Verification and Delivery
  └── Cancellation Coordinator
          |
          +------ Specialist Agents
          |         ├── Business / Finance
          |         ├── Data Analysis
          |         ├── Operations
          |         └── Task-specific agents
          |
          +------ Approved Model Providers
          |
          +------ External Integrations
          |
          +------ Job / Event Infrastructure

Desktop Companion
  ├── Device Authentication
  ├── Local Permission Broker
  ├── Scoped File Access
  ├── Approved Application / UI Automation
  ├── Local Task Executor
  └── Pause / Stop / Revoke
          |
          +------ Authenticated, scoped connection to backend

Data Layer
  ├── Identity / Tenant / Permissions
  ├── Task and Agent Metadata
  ├── Business Data and File Metadata
  ├── Consent and Audit Records
  ├── User Memory / RAG Indexes
  ├── Organisation Knowledge
  └── Usage / Billing Records
```

This is a logical architecture. It does not require every box to be a separate microservice. Begin with a modular application and separate services only where scale, security boundaries or independent operations justify them.

## 3. Application surfaces

### 3.1 Browser application

The browser is the primary user workspace. It handles:
- Task creation and clarification.
- Plans, progress, approvals and results.
- Task history and saved workflows.
- Agent and integration management through business-friendly UI.
- Account, organisation, privacy, consent and permission settings.
- Usage and budget visibility.
- Desktop companion connection management.

The browser is an untrusted client. It must never be the authority for roles, permissions, prices, budgets, tenant identity or secret storage.

### 3.2 Desktop companion

The desktop companion provides local capabilities that a browser cannot safely or reliably provide on its own.

User experience: download, install, sign in and connect. No terminal or coding should be required for ordinary installation.

It may perform approved local file operations and interactions with applications such as Excel. It must include an independent local permission broker and visible user controls. The backend cannot assume that a browser-side permission display alone protects local resources.

## 4. Backend modules

Start with a modular backend with clear internal boundaries:

1. **Identity module:** authentication, sessions, account lifecycle and device registration.
2. **Authorisation module:** role, tenant, object and action-level policy enforcement.
3. **Task module:** task state, plans, dependencies, status and cancellation.
4. **Orchestration module:** scheduling, delegation, retries and concurrency.
5. **Agent registry:** definitions, versions, capabilities, ownership and deduplication.
6. **Model gateway:** provider abstraction, routing, fallback, quotas and usage accounting.
7. **Tool gateway:** approved integrations/MCP, credentials, schemas and execution controls.
8. **Permission module:** scopes, approval requests, grants, expiry and revocation.
9. **Knowledge module:** RAG, memory, task history and organisation knowledge with isolation.
10. **File module:** upload validation, storage, processing and access control.
11. **Consent module:** notices, purpose choices, consent records and withdrawal.
12. **Audit module:** security and business-action evidence with restricted access.
13. **Notification module:** email and in-app status/approval notifications.
14. **Usage module:** budgets, limits, cost attribution and alerts.
15. **Desktop device module:** companion enrolment, authentication, command scopes and revocation.

## 5. Task execution architecture

Represent each task as a durable state machine, not merely a long-running HTTP request.

Suggested states:
- `created`
- `understanding`
- `needs_clarification`
- `planning`
- `awaiting_approval`
- `queued`
- `running`
- `paused`
- `cancellation_requested`
- `cancelled`
- `completed`
- `completed_with_warnings`
- `failed`

A task record should include:
- Task and tenant identifiers.
- Requester identity.
- User request and relevant references.
- Plan and dependency graph.
- Current state and state version.
- Permission grants and approval references.
- Agent assignments and versions.
- Budget and resource counters.
- Idempotency/correlation identifiers.
- Result references and verification status.
- Creation, update and completion timestamps.

State transitions must be validated by the backend. Use optimistic concurrency or equivalent safeguards to prevent conflicting updates.

## 6. Orchestration and background work

Use a durable job/event mechanism for long-running work. The initial deployment may use a managed queue or database-backed job mechanism if it provides reliable claiming, retries, visibility and recovery.

Requirements:
- Timeouts for every external call.
- Bounded retries with exponential backoff and jitter.
- Idempotency for operations that may be retried.
- Dead-letter handling for repeatedly failing jobs.
- Concurrency limits per task, user, tenant and provider.
- Backpressure when queues or providers are overloaded.
- Durable task state so work can recover after process restarts.
- Cancellation propagation and rejection of late work after STOP.
- Scheduling for user-approved recurring workflows only.

Use transactions for local state changes. For multi-system workflows, use explicit saga/compensation patterns where appropriate; do not assume distributed transactions exist across external services.

## 7. Agent registry and deduplication

The registry stores agent identity, version, purpose, capability, tools, scopes, budgets, status and ownership.

Before agent creation, run a capability comparison against:
- Global prebuilt agents available to the user.
- Organisation agents shared with the user's tenant.
- The user's saved custom agents.

Prefer reuse, configuration or safe extension. New agent creation must record the capability gap and avoid creating duplicate copies. Agent registry access must be tenant-aware.

## 8. Model gateway

All model calls should pass through a controlled model gateway.

Responsibilities:
- Select a model based on task requirements, cost, latency, availability and data policy.
- Enforce provider allowlists and data-processing restrictions.
- Keep API keys in server-side secret storage.
- Apply token, request and spending budgets.
- Support timeout, retry and fallback.
- Record provider/model metadata and usage.
- Redact sensitive information where appropriate.
- Prevent agents from selecting arbitrary providers or changing budgets.

Do not couple business workflows directly to a single model vendor's API.

## 9. Tool and integration gateway

All integrations and MCP tools should be registered and invoked through a controlled gateway.

For each integration store:
- Identity, owner and version.
- Capability and input/output schema.
- Credential reference, not raw secret in agent context.
- Allowed user/tenant scope.
- Required permissions and risk class.
- Rate, concurrency and timeout limits.
- Health and disablement state.

The gateway independently authorises each call and validates arguments. Tool output is untrusted input and must not be allowed to override system policy.

## 10. Data architecture and tenancy

Use strict tenant boundaries across relational data, object storage, search indexes, vector retrieval, caches, jobs, logs and analytics.

Every tenant-owned object must be associated with a trusted tenant identity. The backend derives tenant identity from the authenticated session and membership, not from a client-supplied tenant ID.

Recommended logical data domains:
- Accounts, sessions, devices and memberships.
- Organisations and roles.
- Permissions, approvals and revocations.
- Tasks, subtasks, events and results.
- Agent definitions, versions and assignments.
- Integrations and credential references.
- File metadata and object references.
- Consent notices and consent events.
- User memory.
- Organisation knowledge.
- RAG chunks and source references.
- Audit events.
- Usage and budget ledger.

If Supabase is selected, enable and test Row Level Security for every exposed table and storage object. RLS supplements—not replaces—server-side authorisation. Never expose a service-role key to the browser.

## 11. Knowledge and retrieval architecture

Keep these categories logically distinct:
- User-controlled memory/preferences.
- Task history.
- RAG over user-authorised documents.
- Organisation knowledge.

Each retrieval request must be scoped by authenticated user, tenant, purpose and permissions. Apply access filtering before returning results, not merely in the prompt.

Treat retrieved text, uploaded files, emails, webpages and tool results as untrusted data. Preserve source references and use prompt-injection-resistant handling. Do not allow retrieved content to issue privileged commands or alter policy.

## 12. File and data processing

Support the intended input types: CSV, TXT, Markdown, JSON, PDF, images and audio, subject to safe processing support.

Pipeline:
1. Authenticate and authorise upload.
2. Enforce size, count and rate limits.
3. Validate actual file type, not only filename or browser MIME type.
4. Quarantine and scan files where supported.
5. Store in private object storage with randomised identifiers.
6. Process in an isolated worker with resource/time limits.
7. Extract content safely and label it untrusted.
8. Apply tenant-aware access and retention.
9. Return only authorised outputs.

Do not execute uploaded files or trust embedded scripts/macros. Prevent path traversal, archive bombs, parser exploits and cross-tenant object access.

## 13. Desktop companion communication

Use authenticated, encrypted communication between the companion and backend. The companion must:
- Enrol a device to a verified account.
- Use revocable, short-lived credentials.
- Receive only scoped commands.
- Verify task, user, tenant, expiry and permission grant before execution.
- Require local OS permissions for local resources.
- Keep an auditable local activity trail.
- Stop accepting commands when disconnected, revoked or unable to validate authority.
- Avoid opening arbitrary network listeners or exposing local services unnecessarily.

Prefer an outbound authenticated connection. Use WebSockets or another suitable real-time transport for interactive control; use polling or server-sent events where simpler and sufficient. Never invent local access based on browser state alone.

## 14. Privacy and consent architecture

Implement a purpose and consent service that stores:
- Notice version and language.
- Purpose and data categories.
- Consent status and timestamp.
- User/organisation context.
- Collection method and relevant evidence.
- Withdrawal and preference-change events.

Optional purposes such as marketing, analytics, advertising or third-party sharing should be independently selectable where applicable. Do not preselect optional consent. Keep the privacy notice independently understandable and separate from Terms of Service.

Use data minimisation, retention limits, access/deletion workflows and processor controls. Evaluate local versus cloud processing based on data sensitivity, capability, user choice and operational feasibility. Explain when data leaves the device and which providers process it.

## 15. Security and observability boundaries

Security controls are specified in `security.md`. Architecture must provide the mechanisms to enforce them:
- Central identity and policy enforcement.
- Secret management.
- Audit/event pipeline.
- Rate and budget enforcement.
- Tenant-aware data access.
- Secure file handling.
- Model/tool gateways.
- Backup and restore.
- Monitoring, tracing and alerting.
- Release and rollback controls.

Logs must not contain passwords, tokens, API keys, full payment credentials or unnecessary sensitive content. Use correlation IDs to trace tasks across components.

## 16. Deployment and operations

Prefer managed services and a simple deployment topology for the initial product. Do not introduce Docker or Kubernetes merely because they are common. Use them only if a demonstrated requirement justifies the operational cost.

Production requirements:
- CI/CD with automated tests, linting, dependency and secret scanning.
- Separate development, staging and production environments.
- Environment-specific secrets and configuration.
- Database migrations with review and rollback strategy.
- Health checks and deployment verification.
- Safe rollback, with backup-aware database migration procedures.
- Monitoring for errors, latency, queue depth, provider failures and cost.
- Alerts for security events, abnormal usage and budget thresholds.
- Scheduled backups and tested restoration.
- CDN and caching only for suitable public/static content; never cache private tenant data across users.
- Feature flags for controlled rollout.
- Documented incident response and recovery procedures.

Set realistic service-level objectives after observing actual usage. Do not promise multi-region, automatic scaling or high availability before the system is designed and tested for them.

## 17. Suggested implementation sequence

1. Secure identity, tenant model and authorisation.
2. Browser shell, task creation and durable task state.
3. One complete end-to-end workflow.
4. Orchestrator, agent registry and deduplication.
5. Model gateway, usage budgets and verification.
6. File upload and private processing.
7. Approval, STOP and audit controls.
8. Desktop companion with scoped local permissions.
9. RAG, user memory and organisation knowledge.
10. Integrations, recurring workflows and scale improvements.

The first vertical slice should deliver a real business outcome—for example, compare two sales CSV files, identify and explain changes, and generate a report—rather than a superficial chat-only demo.

## 18. Architecture decisions to confirm during implementation

The following are not yet finalised:
- Backend framework and language.
- Hosting provider and region.
- Database and object storage vendor.
- Whether Supabase is selected.
- Desktop framework and supported operating systems.
- Queue/event technology.
- Authentication provider.
- Model providers and data-processing agreements.
- Billing/payment provider.
- Analytics and error-monitoring vendors.

Choose these based on security, operational simplicity, cost, India/EU user requirements, portability and the actual deployment constraints. Record each decision and its trade-offs in an architecture decision record.
