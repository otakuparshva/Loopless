# Loopless — Testing Strategy

**File:** `testing.md`  
**Status:** Draft  
**Purpose:** Establish how we verify that Loopless works correctly, securely, reliably, and as intended before and after deployment.

---

## 1. Testing Objectives

Testing must prove that:

- Every implemented feature behaves according to its approved requirements.
- Users can complete intended workflows without unnecessary friction.
- AI agents perform their assigned tasks correctly.
- Agent orchestration works across multiple specialist agents.
- User permissions are respected.
- User and organization data remain isolated.
- Security controls prevent unauthorized access and misuse.
- Errors are handled safely and clearly.
- The application works across supported devices and browsers.
- Production releases do not introduce critical regressions.

A feature is not complete merely because its interface looks functional.

## 2. Testing Principles

1. Test actual behavior, not just visual appearance.
2. Never treat a successful API response as proof that the intended task succeeded.
3. Test normal, invalid, unexpected, and malicious inputs.
4. Test both successful and failed execution paths.
5. Test permission boundaries and unauthorized actions.
6. Automate repeatable tests wherever practical.
7. Keep test results reproducible.
8. Do not use real customer data in development or testing without an approved reason and safeguards.
9. Do not mark untested functionality as complete.
10. Critical security and data-integrity failures must block release.

## 3. Testing Levels

### 3.1 Unit Testing

Test individual functions and components independently.

Examples:

- Input validation.
- Permission evaluation.
- Agent configuration.
- Workflow state transitions.
- Model-routing decisions.
- Cost calculations.
- File validation.
- Data transformation.
- Utility functions.

### 3.2 Integration Testing

Verify that different application components work together.

Examples:

- Frontend and backend communication.
- Backend and database operations.
- Authentication and authorization.
- AI provider integration.
- Agent-to-agent communication.
- Agent and tool integration.
- File storage and processing.
- MCP and external service connections.
- Background jobs and queues, if implemented.

### 3.3 End-to-End Testing

Test complete user journeys from beginning to end.

Examples:

1. User signs in.
2. User submits a natural-language task.
3. Loopless understands the request.
4. The orchestrator creates an execution plan.
5. Suitable agents are selected.
6. Required permissions are requested.
7. The user approves the action.
8. Agents execute their assigned work.
9. Results are verified.
10. Loopless presents the final result.

The test must verify the actual outcome, not merely that each screen appeared.

### 3.4 Regression Testing

Re-run relevant tests after changes to ensure previously working functionality remains intact.

Regression testing is especially important after changes to:

- Authentication.
- Permissions.
- Agent execution.
- Orchestration.
- Database schemas.
- Memory and knowledge retrieval.
- File processing.
- Integrations.
- Deployment configuration.

## 4. Functional Testing

### 4.1 Authentication and Accounts

Verify:

- Registration works when enabled.
- Login works.
- Logout works.
- Invalid credentials are rejected.
- Password reset works securely.
- Sessions expire according to policy.
- Unauthorized users cannot access protected routes.
- Users cannot assign themselves privileged roles.
- Authentication errors do not reveal sensitive information.

### 4.2 User Roles

Test the three defined roles:

- Regular user.
- Admin.
- Developer.

Verify that each role can perform only its authorized actions.

Test:

- Unauthorized role changes.
- Direct access to restricted URLs.
- API requests made without appropriate privileges.
- Attempts to access another user's or organization's data.
- Attempts to escalate privileges through manipulated requests.

Exact role permissions must follow the approved requirements and `DECISIONS.md`.

### 4.3 Agent Discovery and Creation

Verify:

- Users can discover available agents.
- Agent descriptions accurately reflect capabilities.
- Users can create task-specific agents where permitted.
- Existing equivalent agents are reused or adapted where appropriate.
- Duplicate agents are not created unnecessarily.
- Invalid agent configurations are rejected.
- Agent creation failures are communicated clearly.
- Saved custom agents can be managed according to permissions.

### 4.4 Agent Execution

Verify:

- Agents receive the correct task.
- Agents use only authorized tools.
- Agents stay within granted permissions.
- Agents ask for clarification when necessary.
- Agents request approval for actions outside their permissions.
- Agents stop when instructed.
- Agents report failures accurately.
- Agents do not claim completion without evidence.
- Execution history is recorded according to the product requirements.

### 4.5 Agent Orchestration

Test:

- Correct specialist-agent selection.
- Task decomposition.
- Subtask assignment.
- Agent communication.
- Result aggregation.
- Dependency handling.
- Failure handling.
- Retry behavior.
- Timeouts.
- Cancellation and STOP behavior.

Verify that a failed specialist agent does not cause the orchestrator to report a successful overall task without completing the required work.

### 4.6 Integrations and MCP

Verify:

- Connection and authentication.
- Permission scopes.
- Invalid credentials.
- Expired credentials.
- Revoked access.
- API failures.
- Rate limits.
- Timeouts.
- Retry behavior.
- Disconnection and reconnection.
- Unauthorized tool calls.

External integrations must not receive permissions beyond those explicitly granted.

### 4.7 File Handling

Test all supported file categories:

- CSV.
- TXT.
- Markdown.
- JSON.
- PDF.
- Images.
- Audio.

Verify:

- Valid file uploads.
- Invalid file types.
- Oversized files.
- Corrupted files.
- Malicious files.
- Empty files.
- Unsupported formats.
- Processing failures.
- Unauthorized file access.
- File deletion and retention behavior.

File contents must never be treated as trusted instructions merely because they were uploaded by a user.

### 4.8 Memory and Knowledge

Verify:

- Authorized information can be retrieved.
- User-specific information remains isolated.
- Organization information follows its access permissions.
- Optional memory settings behave as documented.
- Disabling optional memory does not silently disable unrelated history or authorized retrieval.
- Deleted or expired information follows the defined retention policy.
- Retrieval does not expose information from another user or organization.

### 4.9 Multi-Model Routing

Verify:

- Model selection follows configured routing rules.
- Routing considers relevant factors such as complexity, accuracy, speed, cost, and availability.
- Provider failures are handled safely.
- Fallback models work when configured.
- Usage and cost information is recorded correctly.
- Sensitive data is not sent to providers outside approved boundaries.

## 5. Security Testing

Security testing is mandatory before public production release.

### 5.1 Authentication and Authorization

Test:

- Unauthenticated access to `/admin`.
- Direct API access without authentication.
- IDOR/BOLA through modified record identifiers.
- Unauthorized role changes.
- Self-promotion to admin or developer.
- Forged or invalid authentication tokens.
- Expired sessions.
- Password-reset abuse.
- OTP verification bypass attempts.
- Session fixation and related session weaknesses.

### 5.2 Input and Application Security

Test:

- SQL injection.
- Cross-site scripting (XSS).
- Cross-site request forgery (CSRF), where applicable.
- Malicious usernames and profile fields.
- Prompt injection.
- Malicious uploaded files.
- Path traversal.
- SSRF risks in URL-fetching features.
- Unexpected or malformed API payloads.
- Client-side price or quantity manipulation wherever transactions exist.

### 5.3 API and Infrastructure Security

Test:

- Exposed API keys.
- Missing authorization checks.
- Excessive API requests.
- Rate-limit bypass attempts.
- CORS misconfiguration.
- Missing security headers.
- Sensitive information in logs.
- Debug endpoint exposure.
- Dependency vulnerabilities.
- Unauthorized database access.

### 5.4 AI and Agent Security

Test:

- Prompt injection through user instructions.
- Prompt injection inside uploaded files.
- Malicious instructions returned by external tools.
- Attempts to make agents reveal system prompts or secrets.
- Unauthorized tool execution.
- Attempts to bypass approval requirements.
- Agents continuing actions after STOP.
- Agents exceeding task boundaries.
- Agents fabricating successful results.
- Cross-user memory or context leakage.

Security testing must verify that an agent cannot grant itself new permissions.

## 6. Privacy and Consent Testing

Verify:

- Consent is requested before applicable optional processing.
- Separate optional purposes have separate consent controls where required.
- Optional consent is not enabled by default.
- Consent records are stored accurately.
- Consent withdrawal works.
- Privacy settings behave as described.
- Data deletion requests follow the defined process.
- Logs do not unnecessarily expose personal information.
- Third-party integrations receive only permitted information.
- Sensitive information is not retained longer than authorized.

Legal requirements must be validated against applicable jurisdictions before production release.

## 7. Performance and Reliability Testing

Test performance under realistic workloads.

Relevant measurements include:

- API response time.
- Page loading time.
- Database query performance.
- Agent execution duration.
- Concurrent user activity.
- Concurrent agent execution.
- Memory and CPU consumption.
- File-processing duration.
- External provider latency.
- Error rates.

Also test:

- Provider outages.
- Database interruptions.
- Network failures.
- Timeouts.
- Retry behavior.
- Duplicate requests.
- Concurrent updates.
- Background-job failures.
- Recovery after temporary service disruption.

Do not introduce artificial performance targets without defining realistic expected usage.

Performance thresholds are **TBD**.

## 8. User Interface and Accessibility Testing

Verify:

- Layout works on supported screen sizes.
- Navigation is understandable.
- Buttons perform their advertised actions.
- Forms validate inputs correctly.
- Loading states are visible.
- Errors are understandable.
- Empty states are useful.
- Focus indicators are visible.
- Keyboard navigation works.
- Controls have meaningful accessible names.
- Text and controls have sufficient contrast.
- Images have appropriate alternative text.
- Reduced-motion preferences are respected.

Test both the dark theme and Ashes World light theme.

Visual consistency must follow `design system.md`.

## 9. Browser and Device Compatibility

Test the supported browser and device combinations.

Consider:

- Desktop browsers.
- Mobile browsers.
- Tablet layouts.
- Different viewport sizes.
- Keyboard-only navigation.
- Touch interaction.
- File upload behavior.
- Authentication and session behavior.

The final supported browser matrix is **TBD**.

## 10. AI Quality Testing

AI functionality requires more than traditional pass/fail software tests.

Evaluate:

- Task understanding.
- Agent selection accuracy.
- Planning quality.
- Tool selection.
- Instruction adherence.
- Permission compliance.
- Output correctness.
- Hallucination frequency.
- Failure transparency.
- Consistency across repeated runs.
- Cost and execution time.

Maintain representative test cases with expected outcomes and evaluation criteria.

AI tests must include both ordinary tasks and adversarial or ambiguous requests.

A model response that sounds convincing is not sufficient evidence that the task was completed correctly.

## 11. STOP and Cancellation Testing

STOP behavior is a critical safety requirement.

Test:

- STOP before execution.
- STOP during execution.
- STOP during agent delegation.
- STOP while waiting for external services.
- STOP during file processing.
- STOP during scheduled workflows.
- STOP during retries.
- STOP after an agent has requested permission.
- STOP when multiple agents are working concurrently.

Verify:

- New actions are prevented after cancellation.
- Running operations are cancelled where technically possible.
- External operations already submitted are handled honestly.
- The user receives an accurate execution status.
- Agents cannot silently restart a stopped task.
- Scheduled executions respect cancellation and user settings.

## 12. Test Data and Test Environment

Testing must use controlled data.

Rules:

- Use synthetic or anonymized test data.
- Never expose production credentials in test environments.
- Avoid unnecessary real personal information.
- Keep test accounts separate from production accounts.
- Reset test data when necessary.
- Do not allow test automation to modify production records.
- Secure test reports and logs.

Test data must cover normal, invalid, boundary, and malicious cases.

## 13. Automation and Testing Tools

The final testing stack is **TBD**.

Tool selection should be based on the chosen architecture and technology stack.

Potential testing categories include:

| Category | Purpose |
|---|---|
| Unit testing | Verify individual functions |
| Integration testing | Verify connected components |
| End-to-end testing | Verify complete user journeys |
| API testing | Verify endpoints and authorization |
| Security scanning | Identify vulnerabilities |
| Performance testing | Measure behavior under load |
| Accessibility testing | Verify accessible interaction |
| AI evaluation | Measure agent and model quality |
| Regression testing | Detect previously working features breaking |

Do not add tools without a clear testing purpose.

## 14. Defect Severity and Release Blocking

| Severity | Description | Release handling |
|---|---|---|
| Critical | Data breach, privilege escalation, unauthorized execution, severe data loss | Block release |
| High | Major functionality broken or important security weakness | Block affected release |
| Medium | Significant defect with a workaround | Review before release |
| Low | Minor visual or usability issue | May be scheduled for later |

Critical security, privacy, data-integrity, and STOP failures must never be ignored to meet a release deadline.

## 15. Definition of Done

A feature is considered complete only when:

- [ ] Requirements are understood and implemented.
- [ ] Relevant unit tests pass.
- [ ] Relevant integration tests pass.
- [ ] User workflows are verified.
- [ ] Invalid and boundary inputs are tested.
- [ ] Permission boundaries are tested.
- [ ] Security implications are reviewed.
- [ ] Error handling works.
- [ ] Relevant regression tests pass.
- [ ] Accessibility and responsive behavior are checked.
- [ ] Documentation is updated.
- [ ] No critical unresolved defects remain.

A feature must not be marked complete solely because it works in one successful demonstration.

## 16. Release Testing Checklist

### Functional

- [ ] Authentication works.
- [ ] User roles and permissions work.
- [ ] Agent discovery works.
- [ ] Agent creation works.
- [ ] Agent execution works.
- [ ] Orchestration works.
- [ ] Integrations work.
- [ ] File processing works.
- [ ] Memory and knowledge access respect boundaries.
- [ ] Multi-model routing works.

### Security and privacy

- [ ] Authentication and authorization tests pass.
- [ ] IDOR/BOLA tests pass.
- [ ] Input and file security tests pass.
- [ ] API security tests pass.
- [ ] Agent permission tests pass.
- [ ] Prompt-injection tests are performed.
- [ ] STOP and cancellation tests pass.
- [ ] Consent and privacy controls work.
- [ ] No critical security vulnerabilities remain.

### Reliability and usability

- [ ] Error handling is verified.
- [ ] Provider failure handling is verified.
- [ ] Performance is acceptable for expected usage.
- [ ] Monitoring is operational.
- [ ] Backup restoration is tested.
- [ ] Responsive layouts work.
- [ ] Keyboard navigation works.
- [ ] Accessibility checks are completed.

## 17. Testing Decisions Still Required

| Decision | Status |
|---|---|
| Unit testing framework | TBD |
| Integration testing framework | TBD |
| End-to-end testing framework | TBD |
| API testing tools | TBD |
| Security testing tools | TBD |
| Performance testing tools | TBD |
| Accessibility testing tools | TBD |
| AI evaluation framework | TBD |
| Supported browser matrix | TBD |
| Performance thresholds | TBD |
| Test coverage targets | TBD |
| Release approval process | TBD |

Finalized testing decisions must be recorded in `DECISIONS.md`.

## 18. Related Documents

- `PRD.md` — Product requirements.
- `rules.md` — Development and implementation rules.
- `deployment.md` — Production deployment and operations.
- `DECISIONS.md` — Approved project decisions.
- `phases.md` — Controlled development sequence.
- `memory.md` — Project handover and continuity.
- `architecture.md` — System architecture.
- `security.md` — Security requirements and threat model.
- `agent.md` — AI development instructions.
- `design system.md` — UI and design standards.