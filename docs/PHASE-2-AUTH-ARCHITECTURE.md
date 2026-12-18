# Phase 2 — Authentication & Multi-Institute Architecture

Status: preparation / review. No hosted Supabase changes are authorized by this document.

## Goal
Implement secure sign-in and tenant-aware application access for platform administrators, institute owners, institute admins, teachers, and students.

## Existing foundation and constraints
- Next.js 16 App Router, TypeScript, React 19, Tailwind CSS.
- Supabase project: AI Study Mate, Mumbai (ap-south-1).
- Phase 1 schema and RLS tests are on branch `phase-1-database-security`.
- Phase 1 migration has been validated locally only. Hosted Supabase currently has no applied migrations and no public/private application tables.
- The Phase 2 branch must retain Phase 1 artifacts. Hosted migration deployment remains a separate approval gate.
- No public student/institute self-registration.
- One Auth user may have multiple institute memberships, with one role per institute.
- Institute owner/admin access is restricted to their institute. Student/teacher access is scoped by membership and the later assignment/enrollment relationships.
- Never authorize from user-editable `user_metadata`.

## Proposed authentication baseline (approval checkpoint)
1. Email + password sign-in using Supabase Auth.
2. Accounts are provisioned by an authorized institute owner/admin or platform administrator through trusted server-side invitation/provisioning actions; there is no public sign-up route.
3. Invite recipients set their own password through the secure invite flow.
4. Password reset uses Supabase's recovery flow and an allow-listed callback URL.
5. Cookie-based SSR sessions using pinned `@supabase/ssr` and `@supabase/supabase-js` packages.
6. Next.js 16 uses root-level `proxy.ts` (not the pre-Next-16 `middleware.ts`) for session refresh.
7. Server-side identity verification uses the current Supabase SSR guidance (`getClaims` for verified claims; `getUser` when a fresh Auth user record is needed). Do not trust a raw session user object for authorization.
8. Authorization roles come from database membership rows and the private platform-admin registry, never from user-editable metadata.

## Role and routing model
- Platform admin: `/platform-admin`
- Institute owner/admin: `/institute`
- Teacher: `/teacher`
- Student: `/student`
- A user with memberships in multiple institutes selects an active institute after login. The selection is treated only as context; every server operation and database query must independently enforce membership and RLS.
- If no active membership exists, show a safe “Contact your institute” state. Do not silently create a membership.
- If a user has more than one eligible role across memberships, route only after resolving the active institute and its role.
- Unknown, suspended, removed, or inactive memberships are denied by default.

## Security architecture
- Browser receives only Supabase URL and publishable key.
- Supabase secret/service-role key is server-only and must never use a NEXT_PUBLIC_ variable.
- Admin invitation, membership provisioning, platform-admin management, and privileged operations run in trusted server-only code with input validation and audit logging.
- No admin client is imported into browser components or exposed through route responses.
- RLS remains the final data boundary. Hiding a route or navigation item is not authorization.
- Do not copy institute role into user_metadata. Avoid app_metadata as the sole authority because JWT claims can be stale until token refresh.
- Do not expose prompts, answers, secrets, tokens, or credentials in logs.
- Avoid caching authenticated responses across users; apply private/no-store behavior where session-specific data is returned.
- Account disable/removal must also consider active sessions and token revocation; do not assume deleting an Auth user instantly invalidates already-issued access tokens.

## Planned implementation slices
### 2A — Auth client foundation
- Pin compatible versions of `@supabase/ssr` and `@supabase/supabase-js`.
- Add browser/server Supabase client factories.
- Add Next.js 16 `proxy.ts` session refresh with cookie and cache-header handling.
- Validate required environment variables without exposing secrets.
- Add typed auth utilities and safe error handling.

### 2B — Sign-in and recovery
- Build responsive login page (email/password).
- Add secure server action for sign-in and sign-out.
- Add invite acceptance / password setup callback.
- Add forgot-password and reset-password callback flow.
- No public sign-up UI or endpoint.

### 2C — Identity and authorization
- Resolve verified Auth identity to `profiles`.
- Load memberships through the signed-in user's RLS-scoped client.
- Resolve active institute and role server-side.
- Protect role-specific route groups and deny unknown roles.
- Add institute chooser for users with multiple active memberships.
- Validate selected institute on every server action and data request.

### 2D — Account provisioning
- Server-only invitation endpoint for institute users.
- Enforce caller permission and same-institute boundary before invitation.
- New accounts receive Supabase Auth invitations; existing accounts receive a pending membership they must explicitly accept after signing in.
- Each acceptance targets exactly one pending institute membership.
- Invitation creation is rate-limited per actor and institute; browser roles cannot access the private quota table or consume-quota function.
- Platform admins can create institutes and invite the first owner through a protected server action. Platform-admin registry bootstrap remains a documented manual operator procedure; there is no self-service promotion route.
- Prevent client-side role escalation and duplicate memberships.

## Dependencies and operational setup
- Phase 1 migration must be reviewed and separately approved for hosted application before any live Auth-to-profile/membership flow can work.
- Confirm Supabase Auth email delivery/SMTP, Site URL, and allowed redirect URLs before sending real invitations or password reset messages.
- Keep all secrets in server-side environment variables; use a publishable key in the public app.
- No Vercel production deployment in this phase unless separately requested and approved.

## Acceptance gates
- Anonymous visitors cannot reach protected pages or protected data.
- No public signup endpoint exists.
- Valid invited user can accept invitation, set password, sign in, and sign out.
- Invalid credentials produce a generic non-enumerating error.
- Password recovery works only through allow-listed callback URLs.
- Suspended/inactive membership is denied.
- A user with multiple memberships can select each eligible institute, but cannot forge another institute ID to access its data.
- Student, teacher, institute admin, owner, and platform admin routes enforce server-side authorization.
- A normal institute admin cannot create platform admins or provision users into another institute.
- A student cannot access another student's records.
- Session refresh works across server/client navigation without leaking one user's response to another.
- Tests cover authorization boundaries, not just page visibility.

## Explicitly out of scope
- AI chat, voice, quizzes, RAG, billing/subscriptions, and production deployment.
- Applying Phase 1 or Phase 2 migrations to hosted Supabase without separate approval.


## Implemented platform-admin bootstrap
- Route: /platform-admin, protected by a server-side call to public.is_platform_admin().
- The database function returns only a boolean and reads private.platform_admins under a fixed search path.
- Initial operator provisioning instructions are in docs/PHASE-2-PLATFORM-ADMIN-BOOTSTRAP.md.
- The initial platform-admin account has not been selected or provisioned.
