# Phase 1 — Migration and Security Test Plan

Status: LOCAL CI VALIDATION — FINAL RLS HARDENING IN PROGRESS; NOT APPLIED TO HOSTED SUPABASE

## Approval recorded
The user explicitly approved the Phase 1 schema and all three defaults:
- A user may have one membership and one role in each of multiple institutes.
- Teachers may later be assigned to multiple batches through a dedicated assignment table.
- Institute admins receive aggregate usage analytics only; prompt/response content and per-user usage rows are not exposed to them through browser policies.

## Migration
- `supabase/migrations/20261218193000_phase1_core_schema.sql`
- Creates 14 public tables plus the private platform-admin allowlist.
- Adds tenant-safe composite foreign keys, indexes, active-membership helpers, enrollment validation, 23 RLS policies, and explicit least-privilege grants for authenticated clients and the server-only service role.
- Later-phase AI, voice, materials, quiz, and subscription tables are intentionally excluded.

## Security decisions
- `private.platform_admins` is not exposed to browser roles and has RLS enabled with no browser policies.
- Institute membership creation and role changes are server-only.
- No `anon` table grants are included; default table and sequence privileges are explicitly revoked before minimum grants are added.
- Membership authorization requires both an active membership and an active institute.
- Student enrollment is restricted to an active student membership in the same institute.
- Audit writes and consent recording are server-controlled; browser roles cannot modify or delete audit rows.
- Student usage reads are limited to their own records and active institute membership. Institute-wide aggregates must be computed by a server endpoint and must not expose per-student records.
- No policy grants teachers batch-roster or academic catalogue access yet; that requires the future teacher-to-batch assignment table and its own RLS tests.
- Students can read only their own active enrolled academic year, class, and batch. Course, subject, and topic tables remain admin-only until explicit enrollment-to-catalogue relationships are implemented and tested.
- Consent rows are created through a server-side workflow so any required guardian consent can be validated; students cannot self-assert guardian consent through direct table inserts.

## Test files
- `supabase/tests/phase1_schema.test.sql`: pgTAP checks for table creation, RLS enablement, policy count, grants, private platform-admin isolation, server-only write paths, and tenant-safe composite constraints.
- phase1_rls_behavior.test.sql: pgTAP behavior tests for student isolation, institute-admin boundaries, cross-tenant foreign-key rejection, multiple institute memberships, own usage visibility, suspended-institute access, enrolled-only academic-year/class/batch reads, and denial of unlinked course/subject/topic and unassigned teacher catalogue access.

## Local verification procedure
GitHub Actions run #14 passed the earlier 13-assertion RLS test version. Additional catalogue-boundary tests and stricter policies have now been committed and must pass a fresh CI run before Phase 1 is closed.

After installing the current Supabase CLI and Docker:
1. Run `supabase --version`, `supabase --help`, and the relevant `supabase migration new --help` / `supabase test db --help` commands.
2. Initialize or verify the repository's local `supabase/config.toml` without linking or pushing to hosted production. Preserve the prepared migration and test files.
3. Generate a migration filename with `supabase migration new phase1_core_schema`, transfer the reviewed SQL into that CLI-generated file, and remove the manually named draft file.
4. Run `supabase start` using Docker.
5. Run `supabase db reset` against the local stack only.
6. Run `supabase test db` and `supabase db lint` against the local stack.
7. Review migration output and run Supabase security/performance advisors against the disposable local project if supported.
8. Fix all failures and repeat the local test suite.

## Hosted project boundary
The hosted Supabase project `izbawwjygjxrdbgkqteg` remains `ACTIVE_HEALTHY` and still has zero migrations. No SQL, migration, auth setting, or data change has been applied to it. Hosted schema changes require a separate, explicit user approval after local migration and security tests have passed and been reviewed.
