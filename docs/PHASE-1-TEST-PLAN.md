# Phase 1 — Migration and Security Test Plan

Status: PASSED — GitHub Actions run #16; hosted Supabase not changed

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

## Local verification results
GitHub Actions run #16 (commit `965068c551399aaadf8a0cea6422956cb00255d0`) passed:
1. Supabase CLI v3 installation.
2. Local-only Supabase configuration initialization.
3. Disposable local Supabase stack startup.
4. Database reset and migration execution.
5. Migration history verification.
6. Database lint.
7. Phase 1 pgTAP schema and RLS behavior tests; all test steps reported success, including the 24-assertion behavior suite.

Run: https://github.com/name2244done-del/AI-Study-Mate-project-/actions/runs/50297765498

The workflow does not link to the hosted project and does not use hosted credentials or `--remote`. The migration file is already committed with its timestamp; no new migration filename needs to be generated for this prepared Phase 1 change.

## Hosted project boundary
The hosted Supabase project `izbawwjygjxrdbgkqteg` remains `ACTIVE_HEALTHY` and still has zero migrations. No SQL, migration, auth setting, or data change has been applied to it. Hosted schema changes require a separate, explicit user approval after local migration and security tests have passed and been reviewed.
