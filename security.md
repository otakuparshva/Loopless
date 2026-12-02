# Loopless Security, Privacy and Compliance Specification

**Status:** Production security requirements  
**Audience:** Engineering, security, product, operations, QA and legal reviewers  
**Purpose:** Define security controls for the Loopless web application, AI agents, integrations, data and desktop companion.

> This is a security engineering specification, not a completed security audit or legal opinion. A checklist in a document does not prove that a control has been implemented. Verify every control in code, configuration and deployment.

---

## 1. Security objectives

Loopless must protect:
- User accounts and sessions.
- Business and personal data.
- Organisation and tenant boundaries.
- API keys, integration credentials and model-provider secrets.
- Agent prompts, policies, orchestration logic and proprietary workflows.
- Local files and applications accessed through the desktop companion.
- Financial, customer and operational actions.
- Availability, integrity and confidentiality of the service.

Security principles:
- Secure by design and by default.
- Least privilege.
- Defence in depth.
- Zero-trust verification at every boundary.
- Fail securely.
- Minimise data collection and exposure.
- Make sensitive actions visible and auditable.

AI models and agents are not security authorities. The backend independently enforces every protected action.

## 2. Threat model

Assume attackers may:
- Browse hidden URLs such as `/admin`.
- Modify URL IDs, request bodies, headers and client-side state.
- Forge or replay requests, tokens, OTPs and reset links.
- Abuse signup, login, password reset and invitation flows.
- Exploit XSS, CSRF, SQL injection, SSRF, path traversal and unsafe deserialisation.
- Upload malicious files, archives, scripts or prompt-injection content.
- Steal credentials or exploit leaked environment variables.
- Abuse API endpoints, queues, model calls or expensive agent loops.
- Attempt tenant escape or privilege escalation.
- Manipulate prices, quantities, coupons, credits or payment status.
- Exploit dependency, build pipeline, CI/CD or hosting misconfiguration.
- Trick agents through malicious documents, webpages, emails or tool outputs.
- Compromise or misuse a desktop companion.
- Attempt to extract proprietary prompts, tools, policies or internal logic.

## 3. Identity and authentication

- Use a maintained authentication system with secure, supported password hashing (Argon2id preferred where supported; otherwise a current, appropriately configured alternative such as bcrypt).
- Never store plaintext or reversibly encrypted passwords.
- Verify email addresses before enabling sensitive account capabilities.
- Use secure password reset tokens: cryptographically random, single-use, short-lived and stored hashed where feasible.
- Invalidate reset tokens after use and invalidate/revoke relevant sessions after password change or suspected compromise.
- Protect OTP generation and verification against guessing, replay, brute force and race conditions.
- Enforce rate limits on login, signup, verification, password reset and recovery.
- Use generic responses where necessary to avoid account enumeration.
- Support MFA for administrators and privileged accounts; consider offering it to all users.
- Use secure session cookies (`HttpOnly`, `Secure`, appropriate `SameSite`) or an equivalent secure token strategy.
- Rotate session identifiers after authentication and privilege changes.
- Provide session/device review and revocation.
- Set idle and absolute session lifetimes appropriate to risk.
- Protect against CSRF where cookie-based authentication is used.
- Never trust a role, user ID or tenant ID supplied by the browser.

## 4. Authorisation, admin routes and tenant isolation

Hiding an admin route is not security. A user who types `/admin` must still be denied unless the server authorises the request.

- Enforce role and permission checks on every server-side route, API operation, job and data access.
- Apply object-level authorisation to every record/file/task lookup to prevent IDOR/BOLA.
- Derive identity and tenant membership from verified credentials and trusted server state.
- Use least-privilege RBAC, with finer-grained policy checks where necessary.
- Do not allow self-promotion to admin during signup or through client-side fields.
- Require a trusted administrative process for role changes.
- Protect admin functions with MFA and additional monitoring.
- Separate platform administration from tenant administration.
- Test horizontal and vertical privilege escalation.
- Apply tenant isolation to database rows, object storage, search/vector indexes, caches, queues, exports, logs and analytics.
- Deny access by default when policy evaluation fails.

## 5. API keys, environment variables and secrets

- Keep all private API keys and secrets on trusted server-side components.
- Never place provider keys, database service-role keys, signing keys or private credentials in frontend bundles, source maps, public configuration or browser storage.
- Use a secret manager or protected deployment environment variables.
- Maintain separate secrets per environment.
- Ensure `.env`, private key files, local credentials, dumps and secret-bearing logs are excluded from Git.
- Add secret scanning to local development and CI.
- Rotate any secret that has ever been committed, exposed in a build, screenshot, log or browser request. Deleting it from the latest commit is not enough.
- Restrict secret access by service identity and purpose.
- Avoid printing environment variables or secrets in logs and error messages.
- Review build artefacts and source maps for leaked configuration.
- Document secret ownership, rotation and emergency revocation.

## 6. Input handling and application vulnerabilities

### 6.1 Validation and sanitisation
- Validate every input server-side using explicit schemas, type checks, length limits and allowed values.
- Apply contextual output encoding; do not rely on input sanitisation alone.
- Reject unexpected fields where appropriate.
- Normalise and validate filenames, paths, URLs and identifiers.
- Use parameterised database queries and safe ORM patterns.
- Avoid dynamic code evaluation and unsafe shell execution.

### 6.2 XSS
- Use context-aware output encoding.
- Avoid unsafe HTML injection APIs.
- Sanitize rich HTML with a maintained allowlist sanitizer if rich text is required.
- Deploy a restrictive Content Security Policy.
- Test reflected, stored and DOM-based XSS.
- Treat agent outputs, uploaded files and retrieved documents as untrusted content.

### 6.3 Other web risks
- Prevent SQL/NoSQL injection with parameterised queries and safe data access.
- Prevent CSRF for cookie-authenticated state-changing requests.
- Prevent SSRF using outbound request allowlists, DNS/IP validation, redirect controls and network egress restrictions.
- Prevent path traversal and unsafe archive extraction.
- Avoid open redirects.
- Configure CORS with explicit trusted origins; never use permissive wildcard origins with credentials.
- Validate webhooks with signatures, timestamps and replay protection.
- Use safe error handling that does not reveal stack traces or internal details.

## 7. Rate limiting, abuse and resource controls

Apply rate limits and quotas at multiple levels:
- IP/device where appropriate.
- Account and session.
- Tenant/organisation.
- Endpoint and operation.
- Integration/provider.
- Task, agent and tool.
- Email/SMS/OTP delivery.
- File upload and processing.

Use stricter controls for authentication, recovery, expensive operations and public endpoints. Add abuse detection, concurrency caps, request-size limits and backpressure.

AI-specific controls:
- Per-task, per-user and per-tenant model spending caps.
- Token, time, tool-call, delegation and retry budgets.
- Maximum agent depth and concurrency.
- Detection of repeated loops and runaway tasks.
- Provider-level quotas and alerts.
- Kill switches for abusive users, compromised integrations or failing providers.

Do not rely only on frontend limits.

## 8. AI, agent and prompt-injection security

- Treat user prompts, retrieved documents, websites, emails, files and tool outputs as untrusted data.
- Separate trusted system policy from untrusted content.
- Do not allow retrieved content to change permissions, system policy or tool allowlists.
- Enforce tool permissions in the backend, not in model instructions alone.
- Give each agent only the minimum data and tools required.
- Validate tool arguments against schemas and business rules.
- Require approval for high-impact or external actions.
- Verify outputs before delivery or execution.
- Restrict outbound network access and tool destinations.
- Prevent agents from reading secrets, environment variables or unrelated tenant data.
- Defend against indirect prompt injection and data exfiltration.
- Keep proprietary prompts, internal policies and orchestration logic server-side where possible. This reduces exposure but cannot guarantee that a public application cannot be cloned or reverse engineered.
- Log agent/tool actions without logging secrets or unnecessary sensitive content.

## 9. Desktop companion security

- Require explicit user installation, sign-in and device enrolment.
- Authenticate device-to-service communication with revocable credentials.
- Use encrypted transport and short-lived scoped grants.
- Enforce local permissions independently of browser UI and AI agent instructions.
- Limit file access to selected folders/files or explicitly granted scopes.
- Limit application and keyboard/mouse control to approved workflows.
- Show a visible activity indicator and accessible pause, STOP and revoke controls.
- Validate every remote command's user, tenant, task, scope, expiry and approval.
- Fail closed when the service, permission broker or policy check is unavailable.
- Protect local IPC and credential storage using OS facilities.
- Do not expose local unauthenticated network services.
- Do not collect unrelated files, browser profiles, passwords or private data.
- Provide safe update, rollback and uninstall procedures.

## 10. File upload and processing security

- Enforce file size, count, type and rate limits.
- Validate file signatures/content, not only extension or client MIME type.
- Use randomised storage keys and private buckets.
- Quarantine and scan files where supported.
- Process files in isolated workers with CPU, memory, time and recursion limits.
- Defend against archive bombs, path traversal, malformed parsers and embedded active content.
- Never execute uploaded files, scripts or macros as part of ordinary analysis.
- Treat extracted text as untrusted prompt content.
- Enforce tenant and user authorisation for upload, download, preview and deletion.
- Use short-lived signed download URLs where suitable.
- Apply retention and deletion policies to originals, derivatives and extracted content.

## 11. Database and storage security

- Use least-privilege database identities per service.
- Restrict database network access.
- Encrypt connections and storage using managed encryption where available.
- Use parameterised queries and reviewed migrations.
- Apply tenant-aware access controls and test them.
- If Supabase is selected, enable and test RLS for every exposed table and storage bucket; never expose the service-role key.
- Protect backups and exports to the same standard as production data.
- Encrypt sensitive fields where appropriate and manage keys separately.
- Prevent secrets and unnecessary personal data from entering analytics or logs.
- Test backup restoration, not merely backup creation.

## 12. Payment, credits and business integrity

If Loopless introduces payments, billing, credits or transactions:
- Calculate prices and entitlements on the server.
- Never trust client-submitted totals, discounts, quantities or payment status.
- Validate payment provider webhooks cryptographically.
- Use idempotency keys and atomic updates for payment and coupon redemption.
- Prevent replay, double-spend and negative quantity/amount manipulation.
- Keep an auditable ledger for balances, credits and usage.
- Do not let an agent promise or issue refunds without explicit authority and confirmed backend capability.

## 13. Security headers and transport

Use HTTPS everywhere and configure appropriate headers, including:
- Strict-Transport-Security after HTTPS deployment is verified.
- Content-Security-Policy tailored to actual application requirements.
- X-Content-Type-Options: nosniff.
- Referrer-Policy with a privacy-conscious setting.
- Frame protection through CSP `frame-ancestors` and/or suitable legacy controls.
- A restrictive Permissions-Policy.
- Appropriate cache controls for sensitive authenticated responses.

Do not copy a header configuration blindly; test compatibility with required integrations and embedded content. Disable debug mode and prevent detailed stack traces from reaching users.

## 14. CORS and network boundaries

- Allow only required production origins.
- Use exact origin allowlists.
- Do not combine wildcard origins with credentialed requests.
- Restrict allowed methods and headers.
- Validate preflight handling.
- Keep internal services private.
- Restrict server-side outbound network access where possible.
- Protect internal metadata services and private IP ranges from SSRF.
- Document and review every externally exposed endpoint.

## 15. Logging, monitoring and audit

Record security-relevant events such as:
- Authentication successes/failures and recovery.
- Role and permission changes.
- Consent grants and withdrawals.
- Sensitive data access and exports.
- Agent/tool approvals, executions and failures.
- Desktop device enrolment, revocation and local actions.
- Secret/configuration changes.
- Rate-limit and abuse events.
- Administrative actions.

Logs must be access-controlled, tamper-resistant where feasible, time-synchronised and retained according to a documented policy. Do not log passwords, access tokens, API keys, full payment credentials or unnecessary personal data.

Use error tracking and monitoring for availability, latency, exceptions, queue failures, provider errors and unusual spending. Remove debug logs and redact sensitive values.

## 16. Privacy and India DPDP readiness

The applicable legal position must be rechecked at launch and for each market served. The Digital Personal Data Protection Act, 2023 and the Digital Personal Data Protection Rules, 2025 are the relevant Indian framework; do not describe this as a “DPDP Act 2026.”

Build for:
- Clear, standalone, understandable privacy notices.
- Specific and informed consent where consent is the applicable lawful basis.
- Purpose limitation and data minimisation.
- Separate, optional choices for distinct purposes such as marketing or optional tracking where applicable.
- No pre-ticked optional consent.
- Easy consent withdrawal and preference management.
- Records sufficient to demonstrate notice and consent where required.
- Data principal request workflows, including applicable access, correction, erasure and grievance processes.
- Retention limitation and deletion controls.
- Processor/vendor agreements and oversight.
- Reasonable security safeguards.
- Personal data breach assessment, containment and required notifications.
- Additional protections and verifiable parental consent where processing children's data is covered by applicable requirements.

Do not assume that every use of personal data must be consent-based; identify the applicable lawful basis and statutory exceptions with qualified legal review. Do not collect facial biometrics for age verification merely because a social-media reel recommends it. Assess necessity, proportionality, legal basis, security and alternative methods first.

The notified DPDP Rules have phased commencement. Verify the provisions in force and their effective dates at implementation; do not treat every future requirement as already operative or postpone sensible engineering safeguards until commencement.

## 17. Children and age assurance

- Determine whether the product is intended for adults, businesses or children.
- If children may use the service, obtain legal advice on applicable age-assurance and verifiable parental-consent obligations.
- Do not assume exactly 18 is a child; the Act's child threshold is below 18.
- Do not introduce facial recognition or biometric verification without a documented legal, necessity and privacy assessment.
- Minimise collected age/parental data and protect it with strict access and retention controls.

## 18. Cookies, analytics and tracking

- Inventory cookies, pixels, SDKs, analytics and session-replay tools.
- Do not enable optional tracking before the required consent or other legal basis is established.
- Provide meaningful choices and withdrawal where required.
- Mask passwords, payment fields, sensitive data and private business content from session replay.
- Avoid recording keystrokes or private screens unnecessarily.
- Self-host fonts where practical to reduce third-party disclosure and external IP requests.
- Do not load Meta Pixel or advertising trackers by default without legal/privacy review and required user choices.
- Distinguish essential operational communications from marketing messages; provide unsubscribe mechanisms for marketing as required by applicable law.

## 19. Email and external communication

- Verify sender domain configuration (SPF, DKIM and DMARC).
- Use secure, expiring, single-use verification and reset links.
- Avoid sensitive personal information in email subject lines and message bodies.
- Include required unsubscribe controls for marketing communications.
- Keep transactional and marketing purposes distinct.
- Require approval for agent-generated bulk or external communications unless a narrowly scoped workflow is authorised.

## 20. Dependencies, Git and software supply chain

- Pin and review dependencies; update vulnerable packages promptly.
- Remove unused dependencies and permissions.
- Use lockfiles and reproducible build practices where possible.
- Scan dependencies, containers/build artefacts if used, and source for known vulnerabilities and secrets.
- Review transitive dependencies and package provenance for critical components.
- Protect repository branches and CI/CD secrets.
- Require review for production configuration and security-sensitive changes.
- Do not commit `.env`, credentials, private keys, database dumps or production data.
- Generate and retain build/deployment provenance appropriate to project scale.

## 21. Deployment and production readiness

- Separate development, staging and production.
- Disable debug mode and verbose error output in production.
- Use secure environment configuration and secret storage.
- Run automated tests, static analysis, dependency scanning and secret scanning in CI.
- Use least-privilege deployment identities.
- Review CORS, security headers, redirects, DNS and TLS.
- Protect admin interfaces and operational dashboards.
- Configure rate limits, request-size limits and AI spending caps.
- Enable monitoring, error tracking and alerting.
- Maintain tested backups and recovery procedures.
- Use staged deployment and rollback procedures.
- Verify health checks and critical user journeys after deployment.
- Avoid introducing Docker/Kubernetes unless there is a demonstrated need; secure the deployment model actually selected.

## 22. Pre-deployment checklist from the supplied 30-point reel

| # | Item | Verification |
|---:|---|---|
| 1 | Favicon | Correct icon served in supported browsers |
| 2 | Meta title | Accurate title per page |
| 3 | OG image | Correct social preview and metadata |
| 4 | Custom 404 | No internal details; useful navigation |
| 5 | Mobile testing | Core journeys work on mobile/tablet/desktop |
| 6 | Loading states | Accurate, accessible loading feedback |
| 7 | Empty states | Useful first-use and no-data states |
| 8 | Error messages | Safe, clear and actionable |
| 9 | Form success message | Confirm only after backend success |
| 10 | Image compression | Optimised assets without quality loss |
| 11 | Alt text | Meaningful accessible descriptions |
| 12 | Focus states | Visible keyboard focus |
| 13 | API keys in frontend | No private secrets in bundles/network |
| 14 | `.env` in `.gitignore` | Secret files excluded from version control |
| 15 | Supabase RLS | Test every exposed table/bucket if Supabase is used |
| 16 | Rate limiting | Enforced server-side by risk and resource |
| 17 | Input validation | Server-side schema and business validation |
| 18 | AI API spending cap | Hard limits, alerts and runaway protection |
| 19 | Email verification | Secure verification flow |
| 20 | Password reset flow | Single-use, expiring and rate-limited |
| 21 | Sitemap | Correct public-page sitemap |
| 22 | `robots.txt` | Appropriate crawl directives; not access control |
| 23 | Analytics | Privacy-reviewed and consent-aware |
| 24 | Error tracking | Operational visibility with sensitive-data redaction |
| 25 | Database backups | Backups and restoration tested |
| 26 | Privacy policy | Accurate, accessible and current |
| 27 | Cookie banner | Used where required; choices actually enforced |
| 28 | WWW redirect | One canonical HTTPS host |
| 29 | Remove console logs | No secrets or sensitive data in browser logs |
| 30 | Final review | Release checklist and evidence completed |

## 23. Additional Loopless release gates

Before production release, verify:
- STOP cancels queued work and blocks late-arriving tool calls.
- Agents cannot grant themselves permissions or change roles.
- Tenant isolation is tested across APIs, database, files, caches, search and jobs.
- Local desktop access is scoped and revocable.
- Prompt injection cannot bypass backend policy.
- High-impact actions require approval.
- Model and tool budgets stop runaway usage.
- Consent withdrawal propagates to applicable processing.
- Backup restoration and deployment rollback are tested.
- Incident response contacts, roles and notification workflow are documented.

## 24. Security audit procedure

A full security audit must be performed against the actual source code, configuration, infrastructure and deployed application. At minimum:

1. Inventory public routes, APIs, services, integrations, secrets and data stores.
2. Review authentication, session lifecycle, MFA and account recovery.
3. Test role, object and tenant authorisation, including IDOR/BOLA.
4. Inspect environment variables, build output, source maps and Git history for secrets.
5. Review CORS, TLS, headers, cookies, redirects and debug configuration.
6. Test input validation, XSS, CSRF, SQL injection, SSRF and file handling.
7. Test rate limits, abuse controls and AI spending/loop caps.
8. Review database access, RLS/policies, storage and backup restoration.
9. Review agent prompts, tool permissions, prompt injection and data exfiltration paths.
10. Review desktop companion permissions, IPC, device authentication and update process.
11. Scan dependencies and CI/CD supply chain.
12. Review logs, monitoring, incident response and privacy controls.
13. Run automated tests and appropriate manual penetration testing in an authorised environment.
14. Classify findings by severity, assign owners and deadlines, fix and retest.
15. Document residual risks and obtain explicit release approval.

Do not run intrusive tests against third-party systems or production users without authorisation.

## 25. Severity and release policy

- **Critical:** active compromise, remote code execution, authentication bypass, cross-tenant data exposure, secret leakage or unauthorised privileged action. Block release; contain and remediate immediately.
- **High:** exploitable access-control weakness, sensitive data exposure, serious injection or privilege escalation. Block release until fixed or formally risk-accepted by an accountable owner.
- **Medium:** meaningful weakness requiring specific conditions or limited impact. Fix before general availability or document a time-bound mitigation.
- **Low:** hardening or low-impact issue. Track and resolve through normal maintenance.

No unresolved critical issue may be waived for a hackathon deadline.

## 26. Incident response and breach handling

Maintain a response plan covering:
- Detection and triage.
- Containment and credential revocation.
- Preservation of relevant evidence.
- Scope and impact assessment.
- Recovery and service integrity checks.
- Legal/privacy assessment.
- Notifications to affected users, authorities and processors when required by applicable law.
- Post-incident review and corrective actions.

Prepare notification capability for incidents affecting large populations, including 10,000 or more users. Do not assume one universal notification deadline; follow the applicable legal requirements and directions in force.

## 27. Security acceptance criteria

Security is not complete because a checklist is marked. Release requires evidence:
- Tests demonstrate that unauthorised users cannot access admin routes or protected APIs.
- Cross-user and cross-tenant access attempts are denied.
- No private secrets are present in frontend assets or Git history without remediation/rotation.
- Passwords and recovery flows use approved secure mechanisms.
- XSS, CSRF, injection, SSRF and upload controls have been tested.
- Rate limits and spending caps are enforced server-side.
- Database policies and storage access are verified.
- Agent permissions, prompt-injection defences and STOP behaviour are tested.
- Desktop permissions are independently enforced.
- Backups restore successfully.
- Monitoring and incident response are operational.
- Findings have owners, severity, remediation evidence and retest status.

**Important:** This document defines what must be implemented and verified. It does not claim Loopless is currently secure. An actual audit requires the repository, deployment configuration and authorised test environment.
