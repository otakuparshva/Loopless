# Loopless — Deployment Guide

**File:** `deployment.md`  
**Status:** Draft  
**Purpose:** Establish how Loopless reaches production, operates reliably, and is maintained after release.

---

## 1. Deployment Objectives

Loopless must be deployed as a real, usable application—not a demonstration with fake functionality.

The deployment approach must:

- Keep infrastructure as simple as possible without compromising security or reliability.
- Support development, testing, and production environments.
- Protect user data, credentials, uploaded files, and agent execution information.
- Support controlled releases and safe updates.
- Provide monitoring, backups, and recovery procedures.
- Keep infrastructure and operational costs within reasonable limits.
- Allow the platform to grow without unnecessary early complexity.

Avoid introducing infrastructure simply because it is popular. Docker, Kubernetes, and other complex infrastructure must not be default requirements without a concrete technical reason.

## 2. Deployment Environments

Loopless should maintain separate environments for development, testing, and production.

### 2.1 Development

Used during active development.

Requirements:

- Developers can build and experiment with features.
- Use development credentials and test data.
- Never use real customer information unnecessarily.
- Experimental changes must not affect production.
- Debugging tools may be enabled, but must not be exposed publicly.

### 2.2 Testing / Staging

Used to verify application changes before production.

Requirements:

- Resemble production as closely as practical.
- Verify authentication and authorization.
- Test agent creation, execution, orchestration, and integrations.
- Test file uploads and processing.
- Verify permission requests and user approvals.
- Test database migrations.
- Check error handling and recovery.
- Confirm critical workflows before release.

### 2.3 Production

The live application used by actual Loopless users.

Requirements:

- Debug mode disabled.
- Production secrets securely configured.
- Authentication and server-side authorization enforced.
- User and organization data isolated.
- Secure file handling enabled.
- Monitoring and error reporting configured.
- Backups and recovery procedures established.
- No development credentials or test endpoints exposed.

## 3. Hosting and Infrastructure

The final hosting provider and infrastructure are **TBD**.

Infrastructure selection must consider:

- Initial and long-term cost.
- Reliability and availability.
- Deployment simplicity.
- Geographic availability and latency.
- Security capabilities.
- Database and file-storage support.
- Integration compatibility.
- Scalability requirements.
- Ease of maintenance and migration.

Prefer managed infrastructure when it reduces operational complexity and is cost-effective.

Do not finalize infrastructure choices before the architecture and technical requirements are sufficiently clear.

## 4. Environment Configuration and Secrets

Application configuration must be separated from source code.

Potential configuration includes:

- Database connection details.
- Authentication secrets.
- AI provider API keys.
- External integration credentials.
- File-storage credentials.
- Application URLs.
- Email service credentials.
- Monitoring configuration.
- Environment-specific feature settings.

### Rules

1. Never hardcode API keys, passwords, tokens, or private credentials.
2. Never commit real `.env` files to Git.
3. Maintain an `.env.example` with variable names and placeholder values.
4. Validate required environment variables during application startup.
5. Use separate credentials for development, testing, and production.
6. Restrict access to production secrets.
7. Rotate compromised or exposed credentials immediately.
8. Never expose server-side secrets through frontend code or public responses.
9. Ensure deployment logs do not reveal secret values.

## 5. Database Deployment

The database technology and hosting provider are **TBD**.

Deployment requirements:

- Maintain separate development, testing, and production environments.
- Use controlled, versioned database migrations.
- Review migrations before production deployment.
- Back up production data regularly.
- Test database restoration.
- Restrict database access using least privilege.
- Protect user, organization, agent, workflow, and execution records.
- Enforce user and organization data boundaries on the server.
- Avoid destructive migrations without a recovery plan.
- Monitor database performance and storage usage.

Database changes must be compatible with the application release process.

Do not assume that reverting application code automatically reverses database changes.

## 6. Build and Release Process

The exact CI/CD platform is **TBD**.

The expected release process is:

1. Complete the approved development work.
2. Review the changes.
3. Run automated tests.
4. Run linting and static checks.
5. Check dependencies for known vulnerabilities.
6. Validate environment configuration.
7. Build the application.
8. Deploy to testing/staging.
9. Verify critical user workflows.
10. Review security-sensitive changes.
11. Approve the production release.
12. Deploy to production.
13. Run post-deployment health checks.
14. Record the deployed version and release changes.

Production deployment must not happen automatically from unreviewed experimental changes.

## 7. Deployment Safety

Every production release should have:

- A known release version or commit.
- A record of changes.
- Database migration status.
- A recovery point or backup where appropriate.
- A post-deployment verification checklist.
- A documented rollback procedure.

For important releases, consider gradual rollout or other controlled deployment strategies when supported by the infrastructure.

Rollback procedures must account for:

- Application code.
- Database schema changes.
- Background jobs and queued tasks.
- External integrations.
- User data created or modified after deployment.

Never discard user data simply to restore an earlier application version.

## 8. Security Requirements Before Production

Before public production deployment, verify the following.

### Authentication and authorization

- Authentication is correctly configured.
- Admin routes are protected.
- Authorization is enforced server-side.
- Users cannot access another user's records.
- Object-level access checks prevent IDOR/BOLA vulnerabilities.
- Users cannot promote themselves to admin or developer roles.
- Session and token handling is secure.

### Application security

- API keys and secrets are not exposed to the browser.
- Inputs are validated and safely handled.
- Output handling prevents common injection attacks.
- File uploads are validated and safely processed.
- API endpoints have appropriate rate limits.
- CORS is restricted to trusted origins.
- Security headers are configured.
- Debug endpoints and development credentials are not exposed.
- Error messages do not reveal internal implementation details.

### Infrastructure and data security

- Passwords are securely hashed.
- Database access is restricted.
- Production secrets are protected.
- Dependencies are checked for known vulnerabilities.
- Git history and deployment artifacts are checked for leaked secrets.
- Sensitive information is not unnecessarily written to logs.
- TLS is configured for production connections.

A security review must be completed before the first public production release.

## 9. Monitoring and Health Checks

Production must provide visibility into application health and failures.

Monitor relevant areas, including:

- Application availability.
- API errors and response times.
- Database availability and performance.
- Agent execution failures.
- Orchestration failures.
- External AI provider failures.
- Integration failures.
- Queue and background-job failures, if queues are used.
- Resource consumption.
- Infrastructure and AI usage costs.

Health checks should distinguish between application availability and readiness to serve requests.

Logging requirements:

- Do not log passwords, API keys, authentication tokens, or private credentials.
- Avoid unnecessary personal information.
- Protect access to operational logs.
- Apply appropriate log retention.
- Record relevant errors without exposing sensitive user content.

Monitoring technology, alert thresholds, and retention periods are **TBD**.

## 10. Backup and Disaster Recovery

A recovery plan must cover:

- Production database backups.
- User-uploaded files.
- Important application data.
- Configuration and infrastructure documentation.
- Accidental deletion or data corruption.
- Compromised credentials.
- Failed deployments.
- Infrastructure or provider outages.

The project must define:

- Backup frequency.
- Backup retention period.
- Recovery Point Objective (RPO).
- Recovery Time Objective (RTO).
- Backup storage location.
- Restoration responsibilities.
- Backup restoration testing schedule.

These values are **TBD** and must be decided according to actual business and technical requirements.

A backup is not considered reliable until restoration has been tested.

## 11. Updates and Maintenance

After production launch:

- Maintain application dependencies.
- Apply security updates promptly.
- Review third-party service changes.
- Monitor AI provider API changes and deprecations.
- Review database performance.
- Monitor storage and infrastructure costs.
- Remove unused services and dependencies.
- Review access permissions periodically.
- Keep deployment documentation updated.
- Test significant updates before production release.

Avoid unnecessary infrastructure changes that introduce risk without measurable benefit.

## 12. Rollback and Incident Handling

If a production deployment causes a critical failure:

1. Identify the affected release.
2. Stop further rollout.
3. Assess application, user, and data impact.
4. Roll back to the last known stable application release when safe.
5. Restore data only when necessary and through an approved recovery procedure.
6. Verify authentication and critical workflows.
7. Confirm that agent execution and integrations are functioning.
8. Record the incident and its resolution.
9. Identify the root cause.
10. Document preventive actions.

Security incidents must also follow the project's security incident-handling process.

Do not silently delete user data, execution history, or audit records during recovery.

## 13. Cost Management

Loopless must be developed and deployed with its initial budget constraints in mind.

Requirements:

- Prefer suitable free or low-cost managed services.
- Track AI model and API usage.
- Monitor hosting, database, storage, and bandwidth costs.
- Avoid unnecessary always-on infrastructure.
- Configure usage limits or cost alerts where supported.
- Avoid expensive scaling solutions before actual demand requires them.
- Monitor unused resources.
- Keep infrastructure choices replaceable where practical.

Cost optimization must not weaken essential security or data-protection requirements.

## 14. Production Deployment Checklist

### Before deployment

- [ ] Approved development work is complete.
- [ ] Code changes have been reviewed.
- [ ] Automated tests pass.
- [ ] Linting and static checks pass.
- [ ] Application build succeeds.
- [ ] Environment variables are validated.
- [ ] No secrets are committed or exposed.
- [ ] Database migrations are reviewed.
- [ ] Security checks are completed.
- [ ] Required backups or recovery points are available.
- [ ] Staging verification is complete.
- [ ] Release and rollback information is recorded.

### After deployment

- [ ] Application is accessible.
- [ ] Authentication works.
- [ ] User and admin permissions work correctly.
- [ ] User data boundaries are enforced.
- [ ] Agent creation and execution work.
- [ ] Agent orchestration works.
- [ ] Permission requests and approvals work.
- [ ] File uploads and processing work.
- [ ] External integrations work.
- [ ] Logs and monitoring work.
- [ ] No critical errors are reported.
- [ ] Recovery and rollback information is available.

## 15. Decisions Still Required

The following decisions must be finalized during architecture and implementation planning.

| Decision | Status |
|---|---|
| Hosting provider | TBD |
| Frontend deployment platform | TBD |
| Backend deployment platform | TBD |
| Database provider | TBD |
| File-storage provider | TBD |
| CI/CD platform | TBD |
| Domain and DNS configuration | TBD |
| Monitoring and alerting | TBD |
| Logging and retention | TBD |
| Backup frequency | TBD |
| Backup retention | TBD |
| Recovery objectives (RTO/RPO) | TBD |
| Production release approval process | TBD |
| Incident response ownership | TBD |

Once approved, finalized decisions must be recorded in `DECISIONS.md` to prevent contradictions between project documents and future implementation sessions.

## 16. Related Documents

- `PRD.md` — Product requirements and scope.
- `rules.md` — Project-wide development and implementation rules.
- `testing.md` — How application functionality and quality are verified.
- `DECISIONS.md` — Approved product and technical decisions.
- `phases.md` — Controlled development sequence.
- `memory.md` — Project handover and continuity.
- `architecture.md` — System architecture.
- `security.md` — Security requirements and threat model.
- `agent.md` — AI development instructions.
- `design system.md` — UI and design standards.