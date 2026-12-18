# Phase 2 — Implementation Checkpoint

Status: authentication foundation implemented on the Phase 2 branch. Phase 2 is not closed yet.

## Approved product decision
- Email + password sign-in.
- Accounts are issued by institute invitation.
- Public student/institute sign-up is not provided.
- Invite recipients create their own password through the secure invite callback.

## Implemented in this branch
- Pinned Supabase packages: `@supabase/ssr` 0.12.7 and `@supabase/supabase-js` 2.120.1.
- Browser and server Supabase clients with cookie-based SSR sessions.
- Next.js 16 root `proxy.ts` refreshes and verifies session claims.
- Email/password sign-in and sign-out server actions.
- Generic login failure response to avoid account enumeration.
- Password recovery request and password update flow.
- Callback supports PKCE code exchange and Supabase invite/recovery token-hash verification.
- Server-side institute invitation action with role checks:
  - Owner can invite student, teacher, or institute admin.
  - Institute admin can invite student or teacher.
  - Teacher/student cannot invite members.
  - Institute owner/admin can only invite into their own active institute.
- Invitation acceptance requires a signed-in invited account and a password set by the recipient.
- Active membership checks gate student, teacher, and institute owner/admin routes.
- Multiple active institute memberships can be selected; the selected institute is stored in an HttpOnly cookie and re-validated against the database on protected routes.
- No authorization decision reads user-editable user metadata.
- Server-only Supabase secret is kept out of browser environment variables.
- Unit tests cover role routing, safe callback destinations, and invitation role boundaries.

## Current validation
- GitHub Actions run 29 passed:
  - lockfile refresh
  - dependency installation
  - ESLint
  - TypeScript
  - authentication unit tests
  - production build
- The CI workflow now includes a follow-up job to persist the generated package lockfile to this branch after successful validation.

## Not yet completed
- Hosted Phase 1 migration is not applied. Authentication membership queries require the Phase 1 tables to exist in the hosted project.
- Supabase Auth Site URL, allowed redirect URLs, email delivery/SMTP, and production app origin have not been configured.
- Server environment variables are not set on Vercel; no production deployment was performed.
- End-to-end tests with real invited accounts and multi-institute tenant-isolation tests remain pending.
- The current email invitation path creates a new Auth account; adding an already-registered account to a second institute needs a separately designed, verified workflow.
- Platform-admin provisioning and dashboard route remain a separate secured task.

## Safety gates
- No hosted database migration or Auth configuration was changed.
- No production user accounts or emails were created.
- Do not deploy this branch until the hosted Phase 1 schema is separately approved and applied, redirect/email configuration is reviewed, and end-to-end security tests pass.
