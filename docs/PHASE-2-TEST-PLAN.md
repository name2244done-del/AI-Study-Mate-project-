# Phase 2 — Authentication & Multi-Institute Test Plan

Status: automated test plan is wired into branch CI. Application checks have passed on an earlier checkpoint; final local migration/pgTAP and disposable-account end-to-end checks remain required. No hosted Auth settings, migrations, or production accounts are changed by this plan.

## Unit tests
- Environment validation fails clearly when required public Supabase configuration is absent.
- Role resolver rejects unknown, suspended, removed, and inactive memberships.
- Role resolver handles one membership and multiple memberships without guessing an institute.
- Redirect resolver maps only known roles to their intended dashboard.
- Generic login errors do not reveal whether an email account exists.
- Selected institute IDs are validated against the signed-in user's active memberships.

## Local Supabase Auth API integration tests
The `scripts/phase2-local-auth.integration.mjs` script runs only against a loopback API URL (`127.0.0.1` or `localhost`) and refuses non-local endpoints. It uses the disposable local Auth admin API to generate invite/recovery tokens without requiring SMTP, verifies those tokens through the local Auth API, sets an invited user's password, checks successful and failed password login, updates the password after recovery, signs out, checks unauthenticated access rejection, and deletes the disposable user in a `finally` cleanup. The workflow obtains ephemeral local credentials from `supabase status --output env`; it does not link to or authenticate against hosted Supabase.

## Auth integration tests
- Valid invited user accepts an invite token and establishes a local Auth session (token/API level; not the full Next.js browser journey).
- Correct email/password signs in.
- Incorrect credentials fail without account enumeration.
- Sign-out clears the session.
- Expired sessions refresh through the Next.js 16 proxy.
- Recovery token validates and permits a new password in local Auth API tests; full browser callback flow remains a separate test.
- Public sign-up is absent and server endpoints reject unauthenticated provisioning requests.
- Callback URLs outside the allow-list are safely redirected to a fixed safe page.
- Existing-account invitation acceptance activates only the selected pending institute membership.
- Invitation throttling rejects attempts beyond the configured per-admin/per-institute window.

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
- Branch CI runs npm ci, lint, typecheck, auth unit tests, and production build.
- A local-only Supabase workflow rebuilds the database from all migrations, runs database lint, and executes pgTAP assertions for Phase 1 and Phase 2.
- Run Supabase security/performance/health issue checks after the separately approved hosted schema deployment.

## Explicit local-test limitations
- The local integration test uses Supabase Auth's admin `generate_link` endpoint to obtain token hashes; it verifies Auth token and session behavior but does not prove SMTP delivery or that an email reaches a real inbox.
- It does not replace a browser-level end-to-end test of the Next.js pages/server actions, nor a hosted pilot test.
- Hosted Site URL, redirect allow-list, SMTP/provider configuration, real invite delivery, production callback URLs, and a real institute pilot remain unverified until a separately approved external environment is configured.

## Exit criteria
Phase 2 is complete only when all required tests pass in CI, tenant-isolation tests are green, account provisioning is server-only, and a manual end-to-end pilot flow succeeds using test accounts. Hosted migration/configuration and production rollout remain separate approval gates.
