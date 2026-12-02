# Loopless — Product Requirements Document (PRD)

**Document:** `PRD.md`  
**Product:** Loopless  
**Document status:** Initial product requirements baseline  
**Purpose:** Define what Loopless is, who it is for, the problem it addresses, and the product capabilities required to address that problem.

> **Source-of-truth rule:** This PRD is based on the Loopless project description and requirements explicitly supplied by the project owner in the planning conversation. Where a detail has not been decided, it is marked **TBD** rather than invented. Technical implementation details belong in `architecture.md`; agent behaviour belongs in `agent.md`; visual and interaction rules belong in `design system.md`; security requirements belong in `security.md`.

---

## 1. Product overview

### 1.1 Project description

Businesses today rely on multiple disconnected tools, platforms, and technologies to complete their daily operations. Solving even a single complex problem often requires switching between different applications, performing repetitive tasks, and coordinating multiple processes manually.

Existing AI solutions often focus on general-purpose assistance rather than providing small, specialized capabilities that can work together.

Loopless aims to solve this problem by creating a modular AI-powered platform where users can discover, create, connect, and use specialized micro-agents, each designed to perform a specific task. These agents can collaborate through a unified orchestration system to automate workflows and solve complex business problems.

Additionally, external developers can contribute their own agents, allowing the ecosystem to continuously grow and evolve.

By combining different technologies, tools, and specialized agents into one cohesive platform, Loopless creates a collaborative intelligence system inspired by the Frankenstein (Chimera) concept.

### 1.2 Product definition

Loopless is a modular AI-powered business automation platform built around specialised micro-agents that can be discovered, created, connected and used individually or together.

The platform provides a unified orchestration system through which specialised agents collaborate to complete larger business workflows.

Loopless is not intended to be merely a general-purpose chatbot. Its central product value is the ability to combine specialised capabilities, tools and agents into coordinated execution.

---

## 2. Problem statement

Businesses use multiple disconnected applications, platforms and technologies to complete everyday operations.

This creates several related problems:

1. Users must switch between multiple applications to complete one business outcome.
2. Repetitive tasks require manual effort.
3. Processes and tools must be coordinated manually.
4. A complex task may require several specialised capabilities, but those capabilities are not naturally connected.
5. General-purpose AI assistance does not, by itself, provide a modular system of small specialised capabilities that collaborate to complete a workflow.
6. Businesses need a way to combine tools and specialised capabilities without treating every task as an isolated interaction.

Loopless addresses this problem by bringing specialised micro-agents, connected tools and orchestration into one cohesive platform.

---

## 3. Product vision

Create a collaborative intelligence platform in which specialised micro-agents can be discovered, created, connected and coordinated to automate business workflows.

The platform should allow capabilities to be combined rather than requiring users to manage every application and process separately.

The ecosystem should be able to grow through contributions from external developers.

The Frankenstein/Chimera concept represents the combination of different specialised components into one coordinated system.

---

## 4. Target users

### 4.1 Primary user group

Loopless is intended for non-technical business and commerce professionals who need to complete work across multiple tools and processes.

The intended user groups identified during project planning include:

- Business owners.
- Finance professionals.
- Accounting professionals.
- Business analysts.
- Data analysts.
- Operations professionals and teams.
- Sales professionals and teams.
- Other business and commerce professionals with repetitive or multi-step workflows.

### 4.2 User accessibility requirement

Users should not need to understand programming, APIs, MCP, command-line tools or agent-framework configuration to use the core product.

Users should be able to describe the outcome they need in natural language. Loopless should handle the coordination of suitable agents and connected capabilities through the product experience.

### 4.3 External developer ecosystem

External developers are an additional ecosystem participant. They should be able to contribute their own agents so the available capabilities can grow.

The exact developer onboarding, publishing, review, approval, monetisation and distribution model is **TBD** and must not be assumed in implementation.

---

## 5. Product goals

Loopless should:

1. Provide a unified platform for specialised micro-agents.
2. Let users discover and use specialised agents.
3. Let users create agents for specific tasks.
4. Let users connect agents and tools into workflows.
5. Let multiple specialised agents collaborate through a unified orchestration system.
6. Automate complex business problems by coordinating smaller specialised capabilities.
7. Support an ecosystem that can grow through external developer contributions.
8. Make the core experience accessible to non-technical business users.
9. Give users visibility and control over agent activity and permissions.
10. Provide a browser-based workspace and a desktop companion for approved local work.

---

## 6. Product principles and non-goals

### 6.1 Product principles

- **Modular capabilities:** Prefer specialised micro-agents for defined tasks.
- **Collaboration:** Agents should be able to work together through a unified orchestration system.
- **Composability:** Users should be able to connect agents, tools and capabilities into workflows.
- **Accessibility:** Core workflows must be usable by non-technical business users.
- **User control:** Users must be able to inspect activity, approve sensitive actions, pause, stop and revoke access.
- **No unnecessary duplication:** Reuse an existing suitable agent instead of creating a duplicate.
- **Security by design:** Agent and tool actions must remain subject to application-level authorisation and security controls.
- **Incremental delivery:** Build and verify the product in approved phases rather than attempting the entire product at once.

### 6.2 Non-goals

The following are not the product's central purpose:

- A general-purpose chatbot clone.
- A coding assistant as the primary product.
- An unrestricted autonomous agent that can perform any action without user oversight.
- A developer-only interface that requires users to configure APIs, MCP servers or command-line tools manually.

---

## 7. Product surfaces

### 7.1 Browser application

The browser application is the primary Loopless workspace.

It is intended to provide the main user experience for:
- Discovering and using agents.
- Creating and connecting agents.
- Creating and managing workflows.
- Viewing task progress and results.
- Managing approvals and permissions.
- Reviewing task history.
- Managing connected tools and settings.

The exact screen inventory and navigation details are specified further in `design system.md` and must be finalised during design.

### 7.2 Desktop companion

Loopless also includes a desktop companion installed by the user.

The desktop companion supports approved local operations that cannot be performed adequately by the browser alone, including:
- Reading and analysing user-authorised local files.
- Creating, editing and organising files.
- Opening approved applications such as Excel.
- Performing approved keyboard and mouse interactions.
- Copying, moving and renaming files.
- Supporting workflows across approved local applications.

The intended installation experience is straightforward for ordinary users: download, install, sign in and connect. Users should not need to use a terminal or write code.

The user remains the watchdog and must be able to monitor, approve or reject sensitive actions, pause or stop work, and revoke access.

---

## 8. Functional requirements

The following requirements define the intended product capabilities. Implementation order is controlled by `phases.md`, not by the order in this section.

### 8.1 Agent discovery and use

Loopless must provide a way for users to discover available specialised micro-agents and use them for defined tasks.

The product must support:
- Prebuilt specialist agents.
- Dynamically created task-specific agents.
- Saved custom agents for reuse.
- Reuse or adaptation of suitable existing agents.
- Avoidance of duplicate agents that perform equivalent work.

The exact catalogue layout, search filters, categories and metadata are **TBD**.

### 8.2 Agent creation

Users must be able to create or request specialised agents for specific tasks without needing to understand agent-framework implementation.

Before creating a new agent, Loopless must check whether a suitable agent already exists. It should reuse or adapt an existing agent where appropriate rather than creating unnecessary duplicates.

Users should be able to save custom agents for later reuse.

### 8.3 Agent collaboration and orchestration

Multiple specialised agents must be able to collaborate to complete a larger workflow.

The system uses a hybrid model:
- A central orchestrator coordinates planning, task state, delegation, permissions and delivery.
- Specialist agents perform bounded tasks.
- Agents may collaborate or delegate subtasks under orchestrator supervision.

### 8.4 Natural-language task experience

Users should be able to describe a business outcome in natural language.

Loopless should:
- Understand the requested outcome.
- Identify required capabilities.
- Ask for clarification when essential information is missing.
- Plan the work.
- Select or create appropriate agents.
- Identify tools and data access required.
- Obtain necessary permissions.
- Execute the approved workflow.
- Verify the result.
- Present the output and relevant task history.

### 8.5 Tool and technology connections

Loopless must support connecting specialised agents with tools and technologies required for their tasks.

The exact initial integration catalogue, supported providers and external API list are **TBD**. Do not claim an integration exists until it has been implemented and tested.

### 8.6 User permissions and supervision

Users must be able to supervise agent work.

The permission experience must support configurable approval approaches:
- Approval for individual actions.
- Approval for a workflow or session.
- User-defined trusted recurring workflows with clear boundaries.

Users must be able to:
- Inspect what agents are doing.
- Approve or reject sensitive actions.
- Pause or stop work.
- Revoke granted access.

### 8.7 Task history and knowledge

Loopless must support task history and a combined knowledge approach involving:
- User-controlled memory.
- Retrieval-augmented generation (RAG).
- Task history.
- Organisation knowledge.

These data categories must remain logically distinct and access-controlled. Disabling optional memory must not silently disable task history or independently authorised retrieval.

### 8.8 Multi-model support

Loopless should use intelligent model routing rather than relying on a single fixed model for every task.

Routing may consider task complexity, reasoning and accuracy needs, cost, speed, provider availability and fallback options. The model/provider selection must remain an implementation detail unless the user needs to review it.

### 8.9 Desktop operations

The desktop companion must support user-approved local computer operations, including local file and application workflows.

It must provide clear visibility and user control. No hidden local operations or access beyond granted permissions are acceptable.

### 8.10 External developer contributions

External developers are intended to contribute their own agents to the Loopless ecosystem.

This requirement establishes the intended ecosystem direction. The detailed developer portal, agent submission process, review/moderation, trust model, versioning, distribution and commercial model remain **TBD** until explicitly decided.

---

## 9. User roles

The product planning identifies the following role concepts:

- **Regular user:** Uses Loopless, agents, workflows and connected capabilities.
- **Admin:** Manages permitted platform or organisational administration functions.
- **Developer:** Contributes or manages agents and developer-facing ecosystem capabilities.

The exact permission matrix, whether admin and developer roles may be held by the same person, and the separation between platform administration and organisation administration must be defined in `security.md` and `architecture.md`.

No user may grant themselves elevated privileges through signup, URL manipulation or client-side changes.

---

## 10. Supported input types

The planned product input types include:

- CSV.
- TXT.
- Markdown.
- JSON.
- PDF.
- Images.
- Audio.

Support for each type must be implemented and tested before being presented as available. File size limits, processing limits and exact supported formats are **TBD**.

---

## 11. Languages

The product is intended to support multiple languages, including:
- English.
- Hindi.
- German.
- French.
- Spanish.
- Kannada.
- Other languages as prioritised.

Chinese and Arabic were excluded from the earlier stated language preference. The final supported-language list, translation workflow and right-to-left support policy are **TBD**. Do not claim complete multilingual support until the relevant interface and workflows have been translated and tested.

---

## 12. Privacy, security and trust requirements

Security and privacy are core product requirements, not optional later enhancements.

Loopless must be designed to protect:
- User accounts and sessions.
- Business and personal data.
- Organisation and tenant boundaries.
- API keys and integration credentials.
- Agent tools and permissions.
- Local files and applications.
- Proprietary internal prompts, policies and orchestration logic.

Core requirements include:
- Proper authentication and server-enforced authorisation.
- Least-privilege access.
- Tenant isolation.
- Secure secret and environment-variable handling.
- Safe form and file input handling.
- XSS and other common application vulnerability protections.
- Rate limiting and AI usage budgets.
- Secure API endpoints and CORS configuration.
- Security headers and production debug-mode disablement.
- Secure database access and password hashing.
- Git secret scanning and dependency review.
- Audit logging and incident response.
- User-visible permission, pause, STOP and revoke controls.
- Privacy notices, consent management and applicable legal compliance.

The detailed requirements and verification criteria are in `security.md`.

---

## 13. User experience requirements

The product must:
- Be understandable to non-technical business users.
- Avoid requiring users to configure technical agent infrastructure.
- Make task progress and agent activity visible.
- Explain approval requests and permission scope clearly.
- Provide meaningful loading, empty, success and error states.
- Allow users to stop or pause active work.
- Work responsively across desktop, tablet and mobile.
- Meet the accessibility requirements defined in `design system.md`.

The intended visual direction includes a subtle Frankenstein/Halloween identity, low-poly full-body 3D creature artwork, dark mode and the light theme named **Ashes World**. This visual identity must not compromise business usability or accessibility.

---

## 14. Success criteria

The following are product-level success criteria. Numeric targets and analytics definitions are **TBD** and must not be fabricated.

Loopless should demonstrate that:
1. A user can discover and use a specialised agent.
2. A user can request creation of a task-specific agent.
3. The platform reuses an equivalent existing agent instead of unnecessarily duplicating it.
4. Multiple agents can collaborate on a multi-step business workflow.
5. Connected tools can be used within approved permission boundaries.
6. The user can inspect activity and control sensitive actions.
7. The browser application and desktop companion can coordinate an approved workflow.
8. The system can verify and deliver a useful business result.
9. External developer contributions can be supported through the eventually defined ecosystem process.
10. User and organisation data remain isolated and protected.

---

## 15. Scope boundaries and items requiring decisions

The following details have not been fully specified and must remain open decisions rather than being invented:

| Area | Open decision |
|---|---|
| Initial business workflows | Which exact workflows are included in the first usable release? |
| First specialist agents | Which agents must be available in the first release? |
| Initial integrations | Which external tools/platforms are supported first? |
| Developer ecosystem | How developers submit, test, publish and maintain agents |
| Agent marketplace | Whether there is a public catalogue, private catalogue or both |
| Commercial model | Pricing, billing, usage plans and developer compensation |
| Organisation model | Team invitations, workspaces, roles and shared resources |
| Supported operating systems | Desktop companion OS support and release order |
| Authentication provider | Provider and exact login methods |
| Hosting and database | Production providers, regions and deployment topology |
| Analytics | Product analytics approach and consent requirements |
| Service targets | Availability, performance and support targets |
| Quantitative success metrics | Activation, task success, retention, cost and reliability targets |

These decisions should be recorded in `DECISIONS.md` when made.

---

## 16. Dependencies on the other project documents

| Document | Responsibility |
|---|---|
| `agent.md` | Agent lifecycle, orchestration, autonomy, collaboration, permissions and execution behaviour |
| `design system.md` | Visual identity, interface structure, components, responsive behaviour and accessibility |
| `architecture.md` | Application structure, services, data, orchestration, desktop companion and deployment architecture |
| `security.md` | Threat model, authentication, authorisation, privacy, secure implementation and audit requirements |
| `rules.md` | Mandatory instructions and constraints for AI-assisted development |
| `deployment.md` | Hosting, environments, CI/CD, production configuration, monitoring, backups and release |
| `testing.md` | Test strategy and evidence required to verify functionality and quality |
| `DECISIONS.md` | Approved decisions, rationale, alternatives and change history |
| `phases.md` | Ordered implementation phases, dependencies, deliverables and phase gates |
| `memory.md` | Verified project progress, current work, blockers and handover between AI sessions |

If documents conflict, do not silently choose one or invent a resolution. Record the conflict and obtain an explicit project-owner decision. Security requirements must not be weakened by implementation convenience.

---

## 17. Definition of product completion

Loopless is not considered complete merely because a landing page, chat interface or visual prototype exists.

A feature is complete only when:
- Its agreed requirement is implemented.
- Its intended user flow works end to end.
- Required permissions and security controls are enforced.
- Relevant tests pass.
- Errors and partial failures are handled.
- The feature is documented.
- The project progress record is updated with verified evidence.

The overall product is complete only when the agreed release scope has been implemented, tested, security-reviewed and deployed according to the other project documents.

---

## 18. Change control

Changes to product goals, target users, core capabilities or release scope must be reflected in this PRD.

When a change affects architecture, security, agent behaviour, design or phase boundaries:
1. Identify the affected documents.
2. Record the decision and rationale in `DECISIONS.md`.
3. Update the relevant specification documents.
4. Update `phases.md` if delivery order or scope changes.
5. Update `memory.md` with the verified change.

Do not silently expand scope or claim that an undecided feature is approved.
