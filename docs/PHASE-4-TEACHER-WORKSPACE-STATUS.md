# Phase 4 — Teacher Workspace & Learning Content

Last updated: 2026-12-19  
Implementation branch: `phase-4-teacher-workspace`  
Current downstream branch: `phase-5-ai-teacher-text-mvp`  
Pull request: #2 (draft; not merged)  
Hosted Supabase Phase 4 migrations: applied to project `izbawwjygjxrdbgkqteg` in Mumbai.

## Implemented

- Institute owner/admin assignment management for active teachers.
- Teacher assignments are institute-scoped and can target a class, optional batch and optional subject.
- Database composite foreign keys prevent cross-institute class, batch, subject and teacher references.
- Database trigger requires an active teacher membership and an active institute owner/admin as assignment creator.
- Teacher workspace shows assigned teaching contexts.
- Teachers can create, edit, version, publish and archive text-based study materials/topic outlines.
- Editing a published material returns it to draft so changed content is not silently left published.
- Students can read only published materials assigned to their active enrolled class and matching batch.
- Institute admin/owner can view only institute-member display names under a dedicated RLS policy.
- Audit insert policies are scoped to active institute admins/owners and teacher material actions.
- No service-role key is required for Phase 4 teacher/admin page operations.
- Private `learning-resources` storage supports PDF, JPEG, PNG, WebP and TXT files up to 10 MB, with teacher-only uploads/removal and signed links for authorized teachers/enrolled students.
- Uploads validate declared MIME type and file signatures for PDF and image formats; text files reject NUL bytes. Resource changes increment material version and return published materials to draft.
- Vercel Preview environment has branch-specific Supabase public URL, publishable key and callback origin configured.

## Validation evidence

- Hosted Phase 4 migrations were applied successfully.
- Hosted schema inspection confirmed `teacher_assignments` and `learning_materials`, RLS, composite foreign keys, scoped audit policies and private storage bucket configuration.
- Vercel Preview for commit `b86cea34be35e180adb7fab9a14d2a637592e9e7` reached READY; unauthenticated protected-route checks resolved to login without a runtime 500.
- GitHub Application Checks passed on commit `3b3d21485a13b31a3011ff2c7728616312f3aadd`.
- GitHub Local Supabase + Playwright browser E2E run `50488875835` passed on commit `3b3d21485a13b31a3011ff2c7728616312f3aadd`.
- The passing workflow applied all local migrations, ran database RLS/privilege tests, installed Chromium and completed browser E2E.
- Phase 5 branch extends the SQL test suite with AI chat privacy and quota assertions; those newer checks are tracked separately in `docs/PHASE-5-AI-TEACHER-STATUS.md`.

## Remaining external pilot gates

- Real SMTP/invitation delivery remains an external pilot gate from earlier phases.
- Real institute/student account acceptance and hosted tenant-isolation verification remain part of final pilot testing.
- The Supabase leaked-password protection advisor warning remains a separate Auth configuration issue; no paid upgrade was made.
- No merge to main or Production deployment has been performed.

## Acceptance checklist

- [x] CI lint, typecheck, unit tests and production build pass.
- [x] Local Supabase RLS tests cover owner/admin assignment writes, teacher own-assignment reads, student matching-enrolment reads and cross-institute denial.
- [x] Authenticated browser E2E passed for protected student, teacher and institute-admin flows.
- [x] Private file-storage configuration and scoped storage policies verified.
- [x] Student visibility is limited to published material for matching active enrolment/class/batch.
- [ ] Live institute pilot and real SMTP acceptance.
- [ ] Hosted leaked-password protection configuration review.
- [x] No merge to main or Production deployment without separate approval.
