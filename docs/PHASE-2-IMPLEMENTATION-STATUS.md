# Phase 2 — Authentication & Multi-Institute

Status: feature implementation is on the Phase 2 branch. Earlier application CI and local database migration/pgTAP checks passed. A free local Supabase Auth API integration test has now been added to the same disposable local-only workflow; its first run is pending. Do not mark the phase fully closed until the updated workflow passes and the remaining browser/hosted pilot gates are resolved or explicitly recorded as external-environment limitations.

## Approved product decisions
- Email + password sign-in.
- Accounts are issued through institute invitations.
- Public student/institute sign-up is not provided.
- Invite recipients set their own password.
- One Auth user may have multiple institute memberships, with one role per institute.
- Institute owners can invite students, teachers, and institute admins; institute admins can invite students and teachers only.

## Implemented on this branch
- Pinned Supabase SSR/client dependencies and committed lockfile.
- Browser, server, and server-only admin clients.
- Next.js 16 root proxy refreshes/verifies Supabase session claims.
- Email/password login and sign-out; generic credential errors.
- Password recovery and reset flow with fixed callback destinations.
- PKCE and invite/recovery token-hash callback handling.
- New-account invitations through Supabase Auth.
- Existing-account invitations create a pending membership; the user signs in and explicitly accepts it.
- Invitation acceptance activates only the selected institute membership, never every pending membership on the account.
- Owner/admin invitation permission and same-institute checks are performed server-side.
- Atomic invitation throttling: 20 attempts per actor/institute per hour, stored in a private RLS-enabled table and callable only by the server service role.
- Generic invitation confirmation to avoid disclosing whether an email already has an account.
- Active membership/institute checks on student, teacher, and institute admin routes.
- Multiple active institute memberships can be selected; the HttpOnly cookie is revalidated against database membership on protected routes.
- Platform-admin checks use a boolean-only database function over the private platform-admin registry; a protected /platform-admin console can create institutes and invite their first owner.
- Platform admins can create institutes and invite the first owner through a server-only action. Platform-admin bootstrap is documented as a manual operator procedure; no self-promotion endpoint exists.
- Server-only secret key is never exposed through a public environment variable.
- Database pgTAP assertions cover platform-admin and invitation-rate-limit privilege boundaries and RLS.

## Automated validation
- Added `scripts/phase2-local-auth.integration.mjs` and wired it into `.github/workflows/phase1-database-security.yml` after local migrations and pgTAP. It exercises local invite token generation/verification, password setup and login, invalid credentials, recovery token verification, password update, sign-out, unauthenticated user rejection, and disposable Auth user cleanup. It refuses to run unless the API URL is loopback-local.
- The new Auth integration workflow has not yet been run at the time of this documentation update. Its result must be checked before calling the new coverage green.
- GitHub Actions application run 50304229591 passed on commit cf20b74ab0d22aa3b97805ac5841388fa06833dd (platform-admin institute/owner form):
  - npm ci
  - ESLint
  - TypeScript
  - authentication unit tests
  - production build
- Local-only Supabase workflow 50303524935 passed on commit 686b1a11fb5dbc05fe855823df7c51a45a327d09: disposable database startup, full migration reset, migration history, database lint, and Phase 1/2 pgTAP all succeeded. It did not connect to hosted Supabase. Later commits changed only application code and documentation, not SQL migrations or pgTAP tests.

## Remaining closure gates
- Confirm the latest local Supabase migration + pgTAP run succeeds after the final SQL/test edits.
- Complete browser-level end-to-end tests for the Next.js invitation acceptance, existing-account invitation, login/logout, recovery callback, and multi-institute selection using disposable accounts.
- Complete tenant-isolation checks against the disposable local database, including cross-institute ID tampering and suspended memberships. Existing pgTAP checks cover schema/privilege boundaries; the local Auth API script does not replace these authorization scenarios.
- External-environment limitation: local token generation/verification is tested without SMTP, but real email delivery to an inbox is not. Configure Supabase Auth Site URL, allowed redirect URLs, and email delivery/SMTP only after the environment and pilot account are approved.
- Identify the intended first platform-admin account before any manual bootstrap.
- Set production environment variables securely in the hosting dashboard only when production setup is separately approved.

## Explicit safety boundaries
- Phase 1 and Phase 2 migrations have not been applied to hosted Supabase.
- No real invitation emails or production accounts have been created.
- No Vercel production deployment has been made.
- Phase 1/2 have not been merged into main.
- Hosted migration, Auth configuration, initial platform-admin provisioning, production deployment, and final merge each remain separate approval gates.
