# Phase 1 — Migration and Security Test Plan

Status: PREPARED FOR REVIEW — NOT RUN AGAINST HOSTED SUPABASE

## Approval recorded
The user explicitly approved the Phase 1 schema and all three defaults:
- A user may have one membership and one role in each of multiple institutes.
- Teachers may later be assigned to multiple batches through a dedicated assignment table.
- Institute admins receive aggregate usage analytics only; prompt/response content and per-user usage rows are not exposed to them through browser policies.

## Migration contents
`20261218190000_phase1_core_schema.sql` creates the core identity, institute, academic, consent, audit, and usage tables; tenant-safe composite foreign keys; indexes; private membership helpers; enrollment validation; RLS policies; and explicit authenticated-only grants.

Later-phase AI, voice, materials, quiz, and subscription tables are intentionally excluded.

## Security decisions
- `private.platform_admins` is not exposed to browser roles.
- Institute membership creation and role changes are server-only.
- No `anon` table grants are included.
- Membership authorization requires both an active membership and an active institute.
- Student enrollment is restricted to an active student membership in the same institute.
- Audit writes and consent recording are server-controlled; browser roles cannot modify or delete audit rows.
- Student usage reads are limited to their own records and active institute membership. Institute-wide aggregates must be computed by a server endpoint and must not expose per-student records.
- No policy grants teachers batch-roster access yet; that requires the future teacher-to-batch assignment table and its own RLS tests.
- Consent rows are created through a server-side workflow so any required guardian consent can be validated; students cannot self-assert guardian consent through direct table inserts.

## Test files
- `supabase/tests/phase1_schema.test.sql`: pgTAP smoke checks for table creation, RLS enablement, policy count, grants, private platform-admin isolation, server-only write paths, and tenant-safe composite constraints.

## Local verification procedure
The Supabase CLI is not installed in the current execution environment, so the migration filename could not be generated with `supabase migration new`, and no local Postgres stack was available. The file follows the standard timestamped migration naming convention but must be regenerated/validated with the CLI before application.

After installing the current Supabase CLI and Docker:
1. Run `supabase --version` and `supabase --help`.
2. Set up the CLI in the repository without linking or pushing to hosted production.
3. Run `supabase start`.
4. Run `supabase db reset` against the local stack only.
5. Run `supabase test db`.
6. Review migration output and run Supabase security/performance advisors against the disposable local project if supported.
7. Fix all failures and repeat the local test suite.

## Hosted project boundary
No SQL, migration, auth setting, or data change has been applied to hosted project `izbawwjygjxrdbgkqteg`. Hosted schema changes require a separate, explicit user approval after the local migration and tests have been reviewed.
