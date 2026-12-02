# Loopless — Development Phases

**File:** `phases.md`  
**Status:** Draft  
**Purpose:** Convert Loopless requirements and approved decisions into a controlled, sequential development plan.

---

## 1. Purpose

This document establishes how Loopless will be developed from project preparation to production.

It ensures:

- Development follows a logical sequence.
- Dependencies are completed before dependent features.
- Each phase has defined deliverables.
- Each phase has measurable acceptance criteria.
- Features are not implemented prematurely.
- Security, testing, and documentation are included throughout development.
- Progress can be handed over between development sessions without losing context.

**Core rule:** Complete and verify the current phase before proceeding to the next phase.

## 2. Development Principles

1. Follow the approved project documentation.
2. Do not invent requirements.
3. Do not skip foundational work.
4. Build real functionality rather than mock demonstrations.
5. Keep implementation proportionate to the project's actual needs.
6. Prioritize essential functionality over optional features.
7. Verify each completed phase.
8. Update documentation when implementation changes approved decisions.
9. Do not introduce unnecessary infrastructure.
10. Preserve a working application throughout development wherever practical.

## 3. Phase Overview

<text weight="medium" color="default">Development sequence</text>

<list connector="solid" marker="number" gap={2}>
  <list-item>**Phase 0 — Project Preparation**

    Documentation, tools, repository, and development environment.
  </list-item>
  <list-item>**Phase 1 — Technical Foundation**

    Application structure, configuration, database, and core infrastructure.
  </list-item>
  <list-item>**Phase 2 — Authentication and User Management**

    Accounts, sessions, roles, and access control.
  </list-item>
  <list-item>**Phase 3 — Core User Interface**

    Main workspace, navigation, task input, themes, and responsive behaviour.
  </list-item>
  <list-item>**Phase 4 — AI Foundation**

    Model integration, natural-language understanding, and model routing.
  </list-item>
  <list-item>**Phase 5 — Agent System**

    Agent definitions, discovery, creation, storage, and execution.
  </list-item>
  <list-item>**Phase 6 — Orchestration Engine**

    Planning, delegation, collaboration, permissions, and workflow execution.
  </list-item>
  <list-item>**Phase 7 — Tools and File Processing**

    Integrations, MCP connectivity, file handling, and external actions.
  </list-item>
  <list-item>**Phase 8 — Memory and Knowledge**

    User-controlled memory, task history, retrieval, and organization knowledge.
  </list-item>
  <list-item>**Phase 9 — Desktop Companion**

    Approved local file and computer interactions.
  </list-item>
  <list-item>**Phase 10 — Developer Ecosystem**

    External agent contributions and associated management capabilities.
  </list-item>
  <list-item>**Phase 11 — Testing and Hardening**

    Comprehensive functional, security, performance, and usability verification.
  </list-item>
  <list-item>**Phase 12 — Production Deployment**

    Production release, monitoring, recovery, and operational readiness.
  </list-item>
</list>

The phases are a dependency-oriented plan, not a promise that every optional capability must be included in the first release. Scope must follow the approved PRD.

## 4. Phase Details

### Phase 0 — Project Preparation

**Objective:** Establish the documentation and development foundation.

Tasks:

- Review all project documents.
- Resolve contradictions between documents.
- Identify approved decisions and unresolved decisions.
- Set up the source-code repository.
- Establish Git branching and commit conventions.
- Prepare development tools.
- Establish the initial project structure.
- Define the first implementation milestone.

Deliverables:

- Reviewed project documentation.
- Working development environment.
- Repository initialized.
- Initial project structure.
- Initial implementation backlog.

**Acceptance criteria:**

- Required documents are available.
- Important contradictions are resolved or recorded.
- Development tools are accessible.
- Repository is usable.
- Initial implementation scope is approved.

### Phase 1 — Technical Foundation

**Objective:** Establish the application foundation.

Tasks:

- Finalize the initial architecture.
- Select approved frontend and backend technologies.
- Select database and storage technologies.
- Configure environment variables.
- Establish application configuration.
- Implement basic backend structure.
- Implement database connectivity.
- Establish error handling.
- Establish logging.
- Configure development and testing environments.

Deliverables:

- Running application foundation.
- Backend and frontend connectivity.
- Database connection.
- Environment configuration.
- Initial error-handling and logging mechanisms.

**Acceptance criteria:**

- Application starts successfully.
- Frontend can communicate with the backend.
- Database operations work.
- Secrets are not hardcoded.
- Configuration errors are handled safely.

### Phase 2 — Authentication and User Management

**Objective:** Establish secure identity and access management.

Tasks:

- Implement registration and login.
- Implement session management.
- Implement logout.
- Implement account recovery.
- Establish the three user roles.
- Enforce server-side authorization.
- Protect administrative functionality.
- Establish user data boundaries.

Deliverables:

- Working authentication.
- User account management.
- Role-based authorization.
- Protected routes and APIs.

**Acceptance criteria:**

- Users can authenticate and log out.
- Unauthorized requests are rejected.
- Users cannot elevate their own roles.
- Users cannot access another user's protected data.
- Authentication and authorization tests pass.

### Phase 3 — Core User Interface

**Objective:** Build the main Loopless workspace.

Tasks:

- Implement the primary application layout.
- Implement navigation and task-creation sidebar.
- Build the natural-language task input.
- Implement conversation and task states.
- Implement loading, empty, success, and error states.
- Implement dark mode.
- Implement Ashes World light mode.
- Establish the developer theme where applicable.
- Implement responsive layouts.
- Apply the approved design system.

Deliverables:

- Functional main workspace.
- Navigation.
- Task input interface.
- Theme switching.
- Responsive interface.

**Acceptance criteria:**

- Users can navigate the application.
- Task input is functional.
- All visible controls work.
- Loading and error states are clear.
- Layout works across supported screen sizes.
- Accessibility requirements are addressed.

### Phase 4 — AI Foundation

**Objective:** Establish the AI integration and reasoning foundation.

Tasks:

- Integrate the approved AI provider or providers.
- Establish secure server-side model access.
- Implement natural-language request handling.
- Establish model-routing logic.
- Handle provider errors and timeouts.
- Implement appropriate fallback behaviour.
- Establish AI usage tracking and cost controls.
- Validate AI outputs before downstream actions.

Deliverables:

- Working AI communication.
- Natural-language request processing.
- Initial model-routing capability.
- Provider error handling.

**Acceptance criteria:**

- Loopless can process supported user requests.
- Model credentials remain protected.
- Provider failures are handled.
- Unsupported requests are communicated honestly.
- Model routing respects approved constraints.

### Phase 5 — Agent System

**Objective:** Implement the specialist micro-agent foundation.

Tasks:

- Define the agent data model.
- Establish agent capabilities and metadata.
- Implement agent registration.
- Implement agent discovery.
- Implement agent selection.
- Implement agent creation.
- Implement reusable agent storage.
- Implement duplicate-agent detection.
- Implement agent execution interfaces.
- Establish agent-level permissions.

Deliverables:

- Agent management system.
- Agent discovery.
- Agent creation.
- Agent execution foundation.
- Reusable agent records.

**Acceptance criteria:**

- Agents have defined capabilities.
- Suitable agents can be discovered.
- New agents can be created where needed.
- Existing suitable agents can be reused.
- Unauthorized agent capabilities cannot be executed.
- Agent execution results can be inspected.

### Phase 6 — Orchestration Engine

**Objective:** Enable multiple specialist agents to work together.

Tasks:

- Implement task decomposition.
- Implement execution planning.
- Implement agent assignment.
- Implement task dependency management.
- Implement agent collaboration.
- Implement result aggregation.
- Implement execution state tracking.
- Implement permission checkpoints.
- Implement pause, stop, and cancellation.
- Implement failure handling and retries.
- Implement final result verification.

Deliverables:

- Central orchestration engine.
- Multi-agent workflow execution.
- Execution tracking.
- User-controlled permission handling.

**Acceptance criteria:**

- Complex tasks can be decomposed.
- Suitable agents receive appropriate subtasks.
- Dependencies are respected.
- Permissions are enforced.
- Failures are visible.
- Final results are checked before delivery.
- Users can monitor and control execution.

### Phase 7 — Tools and File Processing

**Objective:** Connect Loopless to external capabilities and user-provided files.

Tasks:

- Establish approved integration architecture.
- Implement tool and MCP connectivity.
- Implement credential management.
- Implement connection and revocation flows.
- Implement supported file uploads.
- Implement file validation.
- Implement file processing.
- Implement secure access to uploaded content.
- Establish tool-level permissions.

Deliverables:

- Working external tool connections.
- Supported file upload and processing.
- Integration management.
- Permission-controlled external actions.

**Acceptance criteria:**

- Supported file categories are processed correctly.
- Invalid and unsafe files are rejected.
- Credentials remain protected.
- External actions respect user permissions.
- Integration failures are handled safely.

### Phase 8 — Memory and Knowledge

**Objective:** Implement user-controlled context and knowledge retrieval.

Tasks:

- Implement task history.
- Implement optional user-controlled memory.
- Implement retrieval-augmented generation where approved.
- Implement organization knowledge boundaries.
- Establish memory retrieval permissions.
- Implement supported memory controls.
- Implement data retention and deletion behaviour.

Deliverables:

- Task history.
- User-controlled memory.
- Knowledge retrieval foundation.
- Data isolation and retention controls.

**Acceptance criteria:**

- Relevant authorized context can be retrieved.
- User data remains isolated.
- Optional memory settings behave correctly.
- Disabling optional memory does not silently disable task history.
- Unauthorized information cannot be retrieved.

### Phase 9 — Desktop Companion

**Objective:** Enable approved interactions with the user's local computer.

Tasks:

- Finalize desktop architecture.
- Implement installation and sign-in.
- Establish secure communication with the web application.
- Implement local file access.
- Implement approved application interactions.
- Implement keyboard and mouse operations where required.
- Implement explicit permission requests.
- Implement monitoring and cancellation controls.

Deliverables:

- Desktop companion.
- Secure authentication.
- Permission-controlled local operations.

**Acceptance criteria:**

- Installation is straightforward.
- Users can authenticate.
- Local access requires authorization.
- Operations remain within granted permissions.
- Users can monitor and stop supported operations.
- Unauthorized local access is prevented.

### Phase 10 — Developer Ecosystem

**Objective:** Enable external developers to contribute specialist agents.

Tasks:

- Establish developer onboarding.
- Implement agent submission.
- Define agent metadata and capability declarations.
- Implement validation and review processes.
- Establish publication controls.
- Implement developer management.
- Establish versioning and update procedures.
- Define trust and security requirements.

Deliverables:

- Developer functionality.
- Agent contribution workflow.
- Agent validation and publication foundation.

**Acceptance criteria:**

- Authorized developers can submit agents.
- Agent capabilities are declared.
- Submitted agents undergo required validation.
- Unapproved agents cannot be published as trusted agents.
- Agent updates and ownership are managed correctly.

### Phase 11 — Testing and Hardening

**Objective:** Verify the entire application before public production release.

Tasks:

- Complete unit testing.
- Complete integration testing.
- Complete end-to-end testing.
- Complete regression testing.
- Perform security testing.
- Test prompt-injection scenarios.
- Test access-control boundaries.
- Test file-processing security.
- Perform performance and load testing.
- Test failure and recovery behaviour.
- Test accessibility and responsive behaviour.
- Fix critical and high-severity defects.
- Verify documentation against implementation.

Deliverables:

- Test results.
- Security review findings.
- Defect-resolution records.
- Production readiness assessment.

**Acceptance criteria:**

- Critical workflows pass.
- Critical security issues are resolved.
- High-severity issues are resolved or formally accepted.
- No major unauthorized access paths remain.
- Performance is acceptable for the intended release.
- Recovery procedures are verified.

### Phase 12 — Production Deployment

**Objective:** Release and operate Loopless in production.

Tasks:

- Configure production infrastructure.
- Configure production secrets.
- Configure production database and storage.
- Configure domain and networking.
- Configure TLS and security settings.
- Configure CI/CD.
- Configure monitoring and alerts.
- Establish backups.
- Verify rollback procedures.
- Deploy the approved release.
- Run post-deployment verification.

Deliverables:

- Production application.
- Operational monitoring.
- Backup and recovery setup.
- Release documentation.

**Acceptance criteria:**

- Production application is accessible.
- Authentication and authorization work.
- Critical workflows work.
- Monitoring is operational.
- Backups are configured.
- Recovery and rollback procedures are available.
- No critical production defects remain.

## 5. Phase Gates

A phase cannot be marked complete until its acceptance criteria are verified.

Every phase must have:

1. Defined scope.
2. Implementation work.
3. Relevant tests.
4. Defect resolution.
5. Documentation updates.
6. Acceptance verification.
7. Approval to proceed.

If acceptance criteria fail, the phase remains in progress.

## 6. Change Management

If new requirements appear during implementation:

1. Identify the requirement.
2. Determine whether it already exists in the PRD.
3. Check relevant approved decisions.
4. Evaluate its dependencies and impact.
5. Update the appropriate documentation.
6. Obtain approval when product scope or an approved decision changes.
7. Place the work in the appropriate phase.

Do not introduce unrelated features into the active phase without evaluating their impact.

## 7. Scope Control

The development plan must distinguish between:

- Required functionality.
- Optional functionality.
- Future enhancements.
- Infrastructure improvements.
- Experimental ideas.

A feature should not be added to the first release merely because it is technically interesting.

Prioritize a coherent, secure, working product over a large collection of incomplete capabilities.

## 8. Progress Tracking

Each task should use one of these statuses:

| Status | Meaning |
|---|---|
| Not Started | Work has not begun |
| In Progress | Work is actively being completed |
| Blocked | Work cannot proceed due to a dependency or issue |
| In Review | Implementation is awaiting review |
| Testing | Implementation is undergoing verification |
| Completed | Acceptance criteria have passed |
| Deferred | Work has been intentionally postponed |

A task must not be marked completed just because its code has been written.

## 9. Rules for Future Development Sessions

Every future AI agent or developer must:

- Read `memory.md` before continuing an existing development session.
- Read `PRD.md` and `rules.md`.
- Read `DECISIONS.md`.
- Check the current phase in this document.
- Continue from the latest verified progress.
- Work only on the approved active phase.
- Avoid repeating completed work.
- Avoid skipping dependencies.
- Record changes and test results.
- Update project memory before handing work over.

If the active phase or progress is unclear, inspect the project records instead of guessing.

## 10. Current Phase Tracking

The following table is the authoritative location for phase progress.

| Phase | Name | Status |
|---|---|---|
| 0 | Project Preparation | In Progress |
| 1 | Technical Foundation | Blocked (needs a Supabase project) |
| 2 | Authentication and User Management | Testing (code complete; live Supabase Auth not verified) |
| 3 | Core User Interface | Testing (signed-in screens not yet seen with real data) |
| 4 | AI Foundation | Blocked (no AI provider, D-050) |
| 5 | Agent System | Testing |
| 6 | Orchestration Engine | Testing |
| 7 | Tools and File Processing | In Progress (files done; no tools or MCP approved) |
| 8 | Memory and Knowledge | In Progress (task history and memory done; RAG needs AI) |
| 9 | Desktop Companion | In Progress (v1: pairing, Local Kiro jobs, local permission rules, STOP; native window, local apps and keyboard/mouse not started) |
| 10 | Developer Ecosystem | Not Started |
| 11 | Testing and Hardening | Not Started |
| 12 | Production Deployment | Not Started |

Update this table whenever a phase changes status.

## 11. Related Documents

- `PRD.md` — Product requirements.
- `rules.md` — Development rules.
- `deployment.md` — Production deployment and operations.
- `testing.md` — Testing strategy.
- `DECISIONS.md` — Approved decisions.
- `memory.md` — Project handover and continuity.
- `agent.md` — AI development instructions.
- `design system.md` — UI and design standards.
- `architecture.md` — Technical architecture.
- `security.md` — Security requirements and threat model.

---

**End of phases.md**