# Phase 3 — Institute Admin Dashboard

Status: design approved by user on 2026-12-19. Phase 3A workspace shell code committed; validation pending. No hosted database changes, Preview deployment, main merge or Production deployment have been performed.

## Goal
Give institute owners and institute admins a secure workspace to manage their own institute's people and academic structure. All data access remains scoped to the active institute and enforced server-side with Supabase RLS.

## Starting point
- Base branch: `phase-2-auth-multi-institute`
- Working branch: `phase-3-institute-admin-dashboard`
- Phase 2 application baseline: commit `d1fb4c56f4d018f2255f5cc43fa6737b4e8c1401`
- Existing schema already includes institutes, institute_members, institute_settings, academic_years, courses, classes, batches, subjects, topics, student_enrollments, consent_records, audit_logs, and usage_ledger.
- Existing institute data tables are currently empty; platform-admin registry has two rows.
- No new hosted migrations are planned until separately reviewed and explicitly approved.

## Proposed delivery slices

### 3A — Institute workspace shell
Status: implemented in code; validation pending.
- Responsive desktop sidebar and mobile navigation.
- Active institute identity and role context.
- Overview metrics for active students, teachers, admins, academic years and courses; query errors are not shown as zero counts.
- Quick-start steps and existing member-invitation entry point.
- Uses the authenticated Supabase session and verified active institute ID; RLS remains the final boundary.
- Existing sign-out and multi-institute context remain compatible with Phase 2.
- Commit: `8881e1c5903b904aefa66aea14ec27205708a9dd`.

### 3B — People management
- List institute members with role and status.
- Invite teachers, students, and institute admins according to existing role permissions.
- Display pending invitations/memberships and active/suspended/removed states where supported.
- No cross-institute member search or mutation.

### 3C — Academic structure
- Manage academic years.
- Manage courses, classes, batches, subjects, and topic hierarchy.
- Validate parent-child relationships and prevent cross-institute ID substitution.
- Prefer archive/status transitions over destructive deletion when records are referenced.

### 3D — Student enrolment
- Enrol existing institute members into the correct academic year/class/batch.
- Prevent enrolment unless the user has an active student membership in the same institute.
- Show student lists scoped to the selected class/batch.

### 3E — Audit, accessibility, and responsive QA
- Show useful activity history to authorized institute roles without exposing secrets.
- Test phone and desktop layouts, loading/error/empty states, keyboard access, and form validation.
- Test tenant isolation and role permissions with disposable accounts.

## Authorization matrix (proposed)
- Owner: full institute-level management, including institute admins and academic structure.
- Admin: manage teachers/students and academic structure; cannot create owners or platform admins.
- Teacher: no institute administration access.
- Student: no institute administration access.
- Platform Admin: remains in the separate platform console; does not use institute admin routes as a substitute for global administration.

## Acceptance gates
- Every read and mutation is bound to a verified user and active institute membership.
- RLS is the final data boundary; route hiding alone is insufficient.
- Cross-institute IDs, suspended memberships, removed memberships, and unauthorized role changes are denied.
- Server-only service credentials never reach browser bundles or client responses.
- No destructive data migration or hosted schema change without review and explicit approval.
- Lint, typecheck, unit tests, database/RLS tests, and browser E2E checks pass before Phase 3 closure.
- Preview deployment only after the user separately approves it; no main merge or Production deployment without explicit approval.

## Out of scope for Phase 3
- AI chat/voice, quiz generation, billing, subscriptions, public self-registration, and Production launch.

## Approval boundary
First deliverable is a design proposal and implementation plan. Application code begins only after the user approves the dashboard design direction. Hosted database changes, main merge, and Production deployment each require separate explicit approval.
