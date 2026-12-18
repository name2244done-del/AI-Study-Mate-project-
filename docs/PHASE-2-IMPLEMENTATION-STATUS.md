# Phase 2 — Authentication & Multi-Institute

Status: feature implementation is on the Phase 2 branch. Automated application checks and local database migration/pgTAP checks have passed on the Phase 2 branch. Manual/disposable-account end-to-end and hosted configuration gates remain. Do not mark the phase fully closed until the database run and remaining end-to-end gates pass.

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
- GitHub Actions application run 50304229591 passed on commit cf20b74ab0d22aa3b97805ac5841388fa06833dd (platform-admin institute/owner form):
  - npm ci
  - ESLint
  - TypeScript
  - authentication unit tests
  - production build
- Local-only Supabase workflow 50303524935 passed on commit 686b1a11fb5dbc05fe855823df7c51a45a327d09: disposable database startup, full migration reset, migration history, database lint, and Phase 1/2 pgTAP all succeeded. It did not connect to hosted Supabase. Later commits changed only application code and documentation, not SQL migrations or pgTAP tests.

## Remaining closure gates
- Confirm the latest local Supabase migration + pgTAP run succeeds after the final SQL/test edits.
- Run end-to-end tests for new invite, existing-account invite, acceptance, login/logout, recovery, and multi-institute selection with disposable test accounts.
- Complete tenant-isolation checks against a running test database, including cross-institute ID tampering and suspended memberships.
- Configure Supabase Auth Site URL, allowed redirect URLs, and email delivery/SMTP only after the environment and pilot account are approved.
- Identify the intended first platform-admin account before any manual bootstrap.
- Set production environment variables securely in the hosting dashboard only when production setup is separately approved.

## Explicit safety boundaries
- Phase 1 and Phase 2 migrations have not been applied to hosted Supabase.
- No real invitation emails or production accounts have been created.
- No Vercel production deployment has been made.
- Phase 1/2 have not been merged into main.
- Hosted migration, Auth configuration, initial platform-admin provisioning, production deployment, and final merge each remain separate approval gates.
