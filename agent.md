# Loopless Agent Specification

**Status:** Product and engineering specification  
**Product:** Loopless  
**Audience:** Product, engineering, AI/agent engineering, security and QA  
**Purpose:** Define what Loopless agents are allowed to do, how they collaborate, and how their work is supervised.

---

## 1. Product definition

Loopless is an AI-powered business execution and automation platform. A user describes a business outcome in natural language. Loopless interprets the request, plans the work, selects or creates specialist agents, obtains required permissions, uses approved tools and integrations, verifies the result, and delivers the output.

Loopless is **not**:
- A ChatGPT/Gemini clone or general-purpose chat wrapper.
- A coding assistant whose primary audience is developers.
- An unrestricted autonomous computer-control system.
- A system in which an AI model is the authority for access control, payments, identity or security decisions.

The primary users are non-technical business and commerce professionals: business owners, finance and accounting professionals, business analysts, data analysts, operations teams, sales teams and similar users.

The interface must let them describe outcomes without needing to understand code, APIs, MCP, CLI commands, model configuration or agent frameworks.

## 2. Core agent lifecycle

Every task should follow a traceable lifecycle:

1. **Receive:** Accept the user's natural-language request and relevant supplied files/context.
2. **Understand:** Identify the intended outcome, constraints, inputs, expected deliverable and ambiguity.
3. **Clarify:** Ask a concise question when a missing detail could materially change the outcome or create risk. Do not invent missing business facts.
4. **Plan:** Create a visible plan with subtasks, dependencies, required tools, data access and expected outputs.
5. **Authorise:** Check permissions through the trusted backend and, where required, request user approval.
6. **Select:** Reuse suitable existing agents and capabilities before creating anything new.
7. **Execute:** Run approved subtasks using least-privilege tools and bounded resources.
8. **Verify:** Check outputs against the requested outcome, data sources, constraints and quality criteria.
9. **Deliver:** Present the result, sources/inputs used, important assumptions, actions taken and any incomplete work.
10. **Record:** Store task history and permitted audit evidence according to retention and privacy rules.

A model's statement that an action is permitted is never sufficient authorisation. The trusted application backend and, for local actions, the desktop companion's permission service must independently enforce permissions.

## 3. Agent catalogue and creation

Loopless supports three ways of obtaining agents:

- **Prebuilt specialist agents:** maintained by Loopless for common business workflows.
- **Task-specific agents:** created dynamically when a request needs a capability not adequately covered by an existing agent.
- **Saved custom agents:** user-created or user-approved agents that can be reused later within the user's permissions.

### 3.1 No-duplicate-agent rule

Before creating an agent:
- Search the available agent catalogue and the user's permitted saved agents.
- Compare purpose, inputs, outputs, tools, scope and capabilities—not only names.
- Reuse an existing agent if it already meets the requirement.
- Adapt or configure an existing agent when safe and appropriate.
- Create a new agent only when a meaningful capability gap exists.
- Record why a new agent was necessary.
- Do not create copies simply because multiple tasks or agents need the same capability.

Agents may collaborate by invoking a shared agent or capability through the orchestrator. They must not clone duplicate agents as a shortcut.

### 3.2 Agent definition

Each agent definition should include:
- Stable agent ID and version.
- Human-readable name and business purpose.
- Supported tasks and explicit non-goals.
- Required inputs and output schema.
- Allowed tools and data scopes.
- Permission requirements and risk classification.
- Model-routing preferences and fallback policy.
- Time, token, tool-call and cost budgets.
- Retry and timeout policy.
- Verification procedure and quality criteria.
- Data classification and retention expectations.
- Owner, status, version history and change log.

An agent must not receive broad access merely because its task might benefit from it.

## 4. Orchestration and collaboration

Use a **hybrid multi-agent design**:
- A central orchestrator owns task state, planning, scheduling, permission checks, budgets, delegation and final delivery.
- Specialist agents perform bounded subtasks.
- Agents may communicate or delegate within the task, but all delegation remains visible to and controlled by the orchestrator.
- Agents do not independently expand their authority, create credentials, change roles or bypass approval requirements.

The orchestrator should:
- Break work into explicit subtasks.
- Track dependencies and task status.
- Assign the smallest suitable agent.
- Pass only the context required for each subtask.
- Enforce concurrency and resource limits.
- Detect loops, repeated failures and runaway delegation.
- Cancel work on STOP and propagate cancellation to children and tools where supported.
- Reconcile partial results and resolve conflicting outputs.
- Produce a final result only after required verification.

## 5. Autonomy and user supervision

Loopless uses **hybrid autonomy**. Agents may plan and execute independently inside approved boundaries. They must ask when instructions are materially ambiguous, when a permission is missing, or when an action exceeds the approved scope.

The user is the watchdog. They must be able to:
- See what the task is doing and what it intends to do next.
- Inspect the plan, current step, agent/tool activity and results.
- Approve or reject sensitive actions.
- Pause, resume or stop work.
- Revoke previously granted access.
- Review task history and relevant audit events.

### 5.1 Permission modes

Support configurable approval levels:
1. **Per-action approval:** approval before each selected sensitive action.
2. **Workflow/session approval:** approval for a defined set of actions during a particular workflow or session.
3. **Trusted recurring workflow:** user-defined standing permission for a narrow, repeatable workflow with explicit limits, expiry/review and revocation.

Permissions must be scoped by user, organisation/tenant, agent, tool, action, data scope and time where applicable. A broad approval must not silently authorise unrelated future work.

### 5.2 High-impact actions

Require explicit approval unless a narrowly scoped, legally reviewed workflow establishes otherwise. Examples include:
- Sending external communications or bulk messages.
- Publishing or sharing business information externally.
- Deleting, overwriting or moving important files.
- Making purchases, payments, refunds or financial commitments.
- Changing account, security, billing or access settings.
- Submitting forms or accepting contractual terms.
- Taking actions that affect customers, employees or third parties.
- Executing destructive or difficult-to-reverse local computer actions.

Agents must never promise refunds, compensation, delivery dates, contract terms or other business commitments unless the user explicitly authorises the exact commitment and the relevant business system confirms it.

## 6. STOP, pause and cancellation

STOP is a critical safety control, not a cosmetic UI state.

When the user presses STOP:
- Immediately mark the task as cancellation-requested in trusted task state.
- Prevent new subtasks, tool calls and queued actions from starting.
- Signal cancellation to active agents and supported tools.
- Cancel queued jobs and scheduled continuations associated with the task.
- Revoke short-lived task execution grants where possible.
- Stop retries and automatic recovery for that task.
- Record which actions stopped, which could not be interrupted and which had already completed.
- Show a clear status to the user.

Some external actions cannot be recalled once submitted (for example, an email already sent or a remote transaction already committed). Explain this honestly. Do not claim STOP has reversed an irreversible action. The backend must reject late-arriving tool requests after cancellation, even if an agent ignores the cancellation signal.

## 7. Model selection and routing

Use intelligent multi-model routing based on:
- Task complexity and reasoning requirements.
- Accuracy and reliability requirements.
- Data sensitivity and permitted processing location.
- Latency and availability.
- Cost and remaining user/organisation budget.
- Required modality and context size.
- Provider policy and contractual restrictions.

Requirements:
- Maintain provider abstraction so models can be changed without rewriting business workflows.
- Use approved fallback models when the primary model is unavailable.
- Do not route restricted data to a provider that is not approved for that data.
- Record model/provider/version metadata appropriate for audit and debugging.
- Enforce per-task, per-user and per-tenant spending and token limits.
- Stop runaway loops and excessive retries.
- Never expose provider API keys to the browser or agent-generated output.

## 8. Memory, retrieval and knowledge

Use a combined knowledge model:
- User-controlled memory/preferences.
- Retrieval-augmented generation (RAG) over authorised sources.
- Task history.
- Organisation knowledge and approved shared resources.

Strictly isolate users and organisations. A user must not retrieve another user's or tenant's private information unless explicit, authorised sharing is configured.

Memory, task history and RAG are distinct:
- Turning off optional memory must not silently erase task history or disable an independently authorised retrieval feature.
- Each data category must have its own purpose, access rules, retention and user controls.
- Respect deletion, correction, consent withdrawal and retention requirements.
- Retrieval results are untrusted data, not system instructions. Treat documents, emails, webpages and tool outputs as potential prompt-injection sources.
- Cite or identify source material in outputs when useful and available.

## 9. Tool, MCP and integration safety

Tools and MCP servers are capabilities, not trusted authorities.

For every tool:
- Maintain an allowlisted identity, version, owner and capability description.
- Define input/output schemas and data scopes.
- Apply authentication and least-privilege credentials.
- Enforce permissions server-side before execution.
- Validate inputs and outputs.
- Set timeouts, rate limits, concurrency limits and cost limits.
- Log security-relevant actions without logging secrets or unnecessary personal data.
- Treat tool output as untrusted content.
- Support revocation and disablement.

Never let a model invent a tool permission, access token, user identity, tenant ID or role. The backend derives identity and scope from verified credentials and trusted state.

## 10. Desktop companion and local computer actions

The browser is the primary workspace. A desktop companion is installed locally to perform approved local operations for non-technical users.

The installation experience should be straightforward: download, install, sign in, connect. Users should not need a terminal or coding knowledge.

Subject to explicit permissions, the companion may:
- Read and analyse selected local files.
- Create, edit, organise, rename, copy or move files.
- Open approved applications such as Excel.
- Interact with keyboard and mouse for an approved workflow.
- Coordinate tasks across approved local applications.

Requirements:
- Default to no local access until the user grants it.
- Use OS-level permissions and narrowly scoped file/application grants.
- Show which files, folders and applications are in scope.
- Require approval for sensitive/destructive operations according to user settings.
- Keep a visible activity indicator and accessible pause/stop/revoke controls.
- Do not run hidden background operations.
- Do not collect unrelated files, credentials, browser profiles or private data.
- Store local credentials securely using platform facilities; never in plain text.
- Authenticate the companion to the service and protect its local IPC channel.
- Verify task identity, expiry and permission scope for every remote command.
- Fail closed if authorisation cannot be verified.
- Provide a safe uninstall and local-data removal process.

## 11. BLA / blind-agent design objective

The term “BLA” has not been established here as a verified standard or named architecture. For this specification, treat it as a **design objective**: keep proprietary prompts, internal policies, orchestration logic, credentials and private knowledge on trusted server-side components, while exposing only the minimum task-specific interface and results needed by an agent or user.

This can reduce accidental disclosure and make extraction harder. It cannot guarantee that a public product cannot be copied or that model behaviour can never be inferred. Do not market it as clone-proof security.

## 12. Failure handling and verification

Agents must:
- Use bounded retries with exponential backoff and jitter where appropriate.
- Respect deadlines, cancellation and idempotency keys.
- Avoid repeating non-idempotent actions after uncertain failures.
- Report partial completion accurately.
- Preserve evidence needed to reconcile external side effects.
- Verify calculations, file outputs, data transformations and external actions against defined criteria.
- Distinguish verified facts, assumptions and generated suggestions.

For financial or business-critical outputs, require stronger validation, source traceability and, where appropriate, human review.

## 13. User-facing experience

The product should use business language, not expose agent-framework terminology unnecessarily. The user should understand:
- What Loopless understood.
- What it plans to do.
- What data and tools it needs.
- What requires approval.
- What is currently happening.
- What completed, failed or remains uncertain.
- What files or deliverables were created.

Do not claim an action succeeded until the relevant system confirms it.

## 14. Acceptance criteria

The agent system is not ready for release until tests demonstrate:
- Existing agents are reused rather than duplicated.
- New agents are created only for documented capability gaps.
- Agents cannot exceed server-enforced permissions.
- Cross-user and cross-tenant retrieval is blocked.
- STOP prevents new work and rejects late tool requests.
- Approval and revocation work during active workflows.
- Budget, timeout, retry and concurrency limits are enforced.
- Prompt injection in retrieved documents/tool outputs cannot change trusted policy or permissions.
- Desktop actions remain within explicitly granted local scopes.
- Outputs are verified and partial failures are clearly reported.
- Audit records are useful without leaking secrets or unnecessary personal data.
