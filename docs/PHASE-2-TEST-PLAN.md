# Phase 2 — Authentication & Multi-Institute Test Plan

Status: proposed. Run locally and in CI first. No hosted Auth settings, migrations, or production accounts are changed by this plan.

## Unit tests
- Environment validation fails clearly when required public Supabase configuration is absent.
- Role resolver rejects unknown, suspended, removed, and inactive memberships.
- Role resolver handles one membership and multiple memberships without guessing an institute.
- Redirect resolver maps only known roles to their intended dashboard.
- Generic login errors do not reveal whether an email account exists.
- Selected institute IDs are validated against the signed-in user's active memberships.

## Auth integration tests
- Valid invited user accepts invite and establishes a session.
- Correct email/password signs in.
- Incorrect credentials fail without account enumeration.
- Sign-out clears the session.
- Expired sessions refresh through the Next.js 16 proxy.
- Recovery email callback validates token and sets a new password.
- Public sign-up is absent and server endpoints reject unauthenticated provisioning requests.
- Callback URLs outside the allow-list are rejected or safely redirected to a fixed safe page.

## Authorization matrix
| Actor | Own profile | Own institute membership | Same-institute user administration | Other institute data | Platform admin registry |
|---|---:|---:|---:|---:|---:|
| Anonymous | No | No | No | No | No |
| Student | Own only | Own membership | No | No | No |
| Teacher | Own only | Own membership | No by default | No | No |
| Institute admin | Own only | Same institute only | Per approved policy | No | No |
| Institute owner | Own only | Same institute only | Same institute only | No | No |
| Platform admin | Own only | Explicit platform operations | Explicit platform operations | Explicit platform operations | Server-only |

## Tenant-isolation tests
- A user cannot read, update, or delete another institute's membership by changing institute_id.
- A user cannot choose an institute where they are not an active member.
- A suspended institute or membership blocks access.
- A student cannot read another student's profile, enrollment, consent, or usage rows.
- A teacher receives no roster access until a teacher-to-batch assignment relationship exists.
- Institute admin analytics remain aggregate-only; individual prompts/responses are not exposed.
- A normal user cannot add themselves to platform_admins or change their own role.

## Security and regression checks
- RLS enabled on every exposed application table.
- No service-role/secret key appears in client bundles, source maps, logs, or NEXT_PUBLIC_ variables.
- No authorization decision uses user_metadata.
- Admin-only endpoints verify identity and role server-side and validate input.
- Session-specific responses use safe cache controls.
- Run npm ci, lint, typecheck, production build, unit/integration tests, and existing Phase 1 local migration + pgTAP suite.
- Run Supabase security/performance/health issue checks after the separately approved hosted schema deployment.

## Exit criteria
Phase 2 is complete only when all required tests pass in CI, tenant-isolation tests are green, account provisioning is server-only, and a manual end-to-end pilot flow succeeds using test accounts. Hosted migration/configuration and production rollout remain separate approval gates.
