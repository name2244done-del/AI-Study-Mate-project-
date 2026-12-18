# Phase 1 — Database & Security Design Review

Status: PHASE 1 LOCAL VALIDATION PASSED — FINAL REVIEW COMPLETE; HOSTED MIGRATION NOT APPLIED
Branch: phase-1-database-security
Project: AI Study Mate (`izbawwjygjxrdbgkqteg`)

## 1. Phase 1 goal

Establish a secure, multi-institute PostgreSQL foundation before student accounts or learning data are introduced. Every institute-owned record must be tenant-scoped and protected by Row Level Security (RLS). No production student data is part of this phase.

## 2. Decisions and security boundaries

- Authentication identity comes from Supabase Auth (`auth.users`). The app profile table stores presentation/preferences only; it is not an authorization source.
- Institute roles are stored in `public.institute_members`: `owner`, `admin`, `teacher`, `student`.
- Platform-level `super_admin` access is separate in `private.platform_admins`; institute membership never grants platform administration.
- Membership and role changes are server-controlled. A student cannot insert their own membership, change their role, or move themselves to another institute.
- Authorization must not rely on user-editable `user_metadata`. Avoid stale role claims in JWTs as the source of truth.
- RLS is enabled on every table in an exposed schema. Explicit table grants are included in migrations because new public tables are no longer automatically exposed by default in current Supabase projects.
- Authorization helper functions, if required to avoid recursive membership policies, live in a non-exposed schema, use a fixed `search_path`, check `auth.uid()`, and have execution revoked from `PUBLIC` before granting only the minimum required role.
- No service-role key or AI provider secret is shipped to browser code.
- Student AI conversation content is private to the student by default. Teachers/admins receive aggregate learning analytics only unless a separately disclosed and consented feature is approved.
- Voice recordings are not retained by default. Consent and retention rules must be defined before voice storage is introduced.
- Collect the minimum personal information necessary. Do not store exact birth dates unless a later, justified requirement and appropriate consent review exists.

## 3. Core schema proposal

### Identity and platform

| Table | Important columns | Purpose |
|---|---|---|
| `public.profiles` | `user_id` PK/FK to `auth.users`, `display_name`, `avatar_path`, `preferred_language`, timestamps | Non-authoritative profile/preferences |
| `private.platform_admins` | `user_id` PK/FK to `auth.users`, `granted_by`, `created_at` | Explicit platform super-admin allowlist; private schema, server-managed |
| `public.institutes` | `id`, `name`, `slug`, `status`, `created_at`, `updated_at` | Tenant root |
| `public.institute_members` | `id`, `institute_id`, `user_id`, `role`, `status`, `created_at`, `updated_at` | Membership and institute role; unique `(institute_id,user_id)` |
| `public.institute_settings` | `institute_id` PK, branding/config JSON with validated fields, timestamps | Per-institute settings |

### Academic structure

| Table | Important columns | Purpose |
|---|---|---|
| `public.academic_years` | `id`, `institute_id`, `name`, `starts_on`, `ends_on`, `is_active` | Academic-year boundaries |
| `public.courses` | `id`, `institute_id`, `name`, `code`, `description`, `status` | Institute course/program catalog |
| `public.classes` | `id`, `institute_id`, `academic_year_id`, `name`, `level` | Class/grade or cohort |
| `public.batches` | `id`, `institute_id`, `class_id`, `name`, `status` | Teaching batches |
| `public.subjects` | `id`, `institute_id`, `name`, `code` | Subjects |
| `public.topics` | `id`, `institute_id`, `subject_id`, `parent_topic_id`, `title`, `sort_order` | Topic hierarchy |
| `public.student_enrollments` | `id`, `institute_id`, `student_user_id`, `academic_year_id`, `class_id`, `batch_id`, `status` | Student placement/enrollment |

### Consent, audit and operations

| Table | Important columns | Purpose |
|---|---|---|
| `public.consent_records` | `id`, `institute_id`, `user_id`, `consent_type`, `policy_version`, `status`, `recorded_at`, `withdrawn_at` | Versioned consent/acknowledgement records; guardian flow only where required |
| `public.audit_logs` | `id`, `institute_id` nullable for platform events, `actor_user_id`, `action`, `target_type`, `target_id`, `metadata`, `created_at` | Append-only security/admin audit trail; never store secrets or message contents |
| `public.usage_ledger` | `id`, `institute_id`, `user_id`, `feature`, `provider`, `model`, token/time units, estimated cost, `created_at` | Usage and cost metering; no prompt/response body |

### Later-phase tables (not created in this migration)

`ai_sessions`, `ai_messages`, `ai_feedback`, `voice_sessions`, `study_materials`, `material_chunks`, `question_banks`, `questions`, `quizzes`, `quiz_attempts`, `quiz_answers`, `subscriptions`.

These will be introduced with the feature phase that needs them, each with tenant scope, RLS, retention rules, and tests.

## 4. Tenant integrity rules

- Every institute-owned table includes `institute_id NOT NULL` (except explicitly platform-global records).
- Use composite unique keys and foreign keys such as `(id, institute_id)` so a row cannot reference a parent from another institute.
- `institute_members` has at most one membership per user per institute; a user may belong to multiple institutes, with a separate role in each.
- `student_enrollments.student_user_id` must have an active `student` membership in the same institute. Enforce through a controlled server workflow/constraint trigger only after reviewing the implementation details.
- Index every `institute_id`, membership lookup `(user_id, status)`, and foreign-key path used by RLS.
- Soft status fields are preferred for institutes/memberships; avoid cascading deletion of academic history.

## 5. Access matrix (intended)

| Resource | Student | Teacher | Institute admin/owner | Super admin |
|---|---|---|---|---|
| Own profile | Read/update allowed fields | Same | Same | Platform support only when necessary and audited |
| Institute details/settings | Read limited institute details | Read | Manage own institute | Manage platform |
| Memberships | Read own membership only | Read relevant class rosters | Manage own institute memberships | Platform-level management |
| Academic years/classes/batches | Read only enrolled records | No roster access until assignment table exists | Manage own institute | Platform support |
| Courses/subjects/topics | Admin-managed; student access waits for explicit enrollment mapping | No access until assignment/mapping exists | Manage own institute | Platform support |
| Enrollments | Read own | Read assigned students | Manage own institute | Platform support |
| Consent records | Read own | No general access | Limited institute compliance view | Audited platform support |
| Audit logs | No | No | Own institute, limited | Platform-wide, audited |
| Usage ledger | Own usage summary | No individual student prompt data | Institute aggregate | Platform aggregate/cost operations |
| AI conversations | Own only | No default access | No default access | No default access; exceptional support process only if separately approved |

## 6. RLS implementation approach

- Default deny: enable RLS before granting any browser role access.
- Grant only required table privileges to `authenticated`; do not grant `anon` access to private institute tables.
- Keep `private` schema outside exposed API schemas and do not grant browser roles broad schema usage.
- Membership-aware policies must check both `auth.uid()` and active membership in the same `institute_id`.
- Role-specific write policies must distinguish owner/admin from teacher/student.
- Membership role changes, platform-admin changes, audit writes, and privileged provisioning are server-only.
- UPDATE policies include both `USING` and `WITH CHECK`; read policies are present where UPDATE requires row visibility.
- Views, if introduced, use `security_invoker = true` on PostgreSQL 15+.
- Avoid `SECURITY DEFINER` unless required for a narrow membership helper; if used, isolate it in `private`, pin `search_path`, verify the caller, revoke default `PUBLIC` execute, and test it.

## 7. Migration sequence

1. Create private authorization schema and narrowly scoped helper(s), if needed.
2. Create profiles, institutes, institute_members, and platform_admins.
3. Create academic-year/course/class/batch/subject/topic/enrollment tables with tenant-safe composite constraints.
4. Create institute settings, consent records, audit logs, and usage ledger.
5. Add indexes and constraints.
6. Enable RLS on every exposed table.
7. Add explicit grants and role-specific policies.
8. Add append-only audit protections and server-only write paths.
9. Run security/advisor checks and automated cross-tenant tests.

The migration has been executed only against disposable local Supabase databases in GitHub Actions. No SQL has been applied to the hosted Supabase project.

## 8. Verification results

- Unauthenticated access is denied by the explicit privilege baseline and RLS/grant review.
- Student A cannot read or update Student B's profile, enrollment, or records.
- A student cannot add themselves to an institute or promote their role.
- A teacher cannot access classes, batches, courses, subjects, or topics until explicit teacher-to-batch/class assignment relationships and matching RLS policies exist.
- A student can read only their own active enrolled academic year, class, and batch. Courses, subjects, and topics remain admin-only until explicit enrollment-to-catalogue relationships exist.
- Institute A admin cannot read or modify Institute B records, including via guessed UUIDs.
- A suspended member loses access according to the agreed session/token strategy.
- A normal institute admin cannot access `private.platform_admins` or platform-wide data.
- Cross-institute foreign-key combinations are rejected.
- Audit records cannot be edited/deleted by normal institute roles.
- GitHub Actions run #16 passed local Supabase startup, database reset/migration execution, migration history, database lint, and both pgTAP test files. The RLS behavior suite includes 24 assertions.
- Local disposable Supabase stack shutdown is part of the workflow; hosted Supabase remains unchanged.

## 9. Approval and production boundary

User approval recorded: the user explicitly approved this schema and all three defaults on 2026-12-18.

1. Multiple institute memberships per user are allowed, with one role per institute.
2. Teachers may be assigned to multiple batches through a future assignment table.
3. Institute owners/admins receive aggregate AI usage only; no default access to student prompts/responses or per-student usage rows.

The migration and two pgTAP test files are committed on `phase-1-database-security`. GitHub Actions run #16 passed the full local-only validation suite, including the tightened academic catalogue access tests. See `docs/PHASE-1-TEST-PLAN.md`.

No SQL has been applied to hosted Supabase. Applying this prepared migration to the hosted project is a separate production operation and requires a separate explicit approval.
