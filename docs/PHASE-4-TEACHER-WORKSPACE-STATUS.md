# Phase 4 — Teacher Workspace & Learning Content

Last updated: 2026-12-19
Branch: `phase-5-ai-teacher-text-mvp` (Phase 4 code remains on its original feature branch and is the parent of Phase 5)
Pull request: #2 (draft; not merged)
Hosted Supabase migration: applied to project `izbawwjygjxrdbgkqteg` in Mumbai.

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

- Hosted migrations `phase4_teacher_workspace` and `phase4_scoped_profile_audit_policies` both applied successfully.
- Supabase schema inspection confirms `teacher_assignments` and `learning_materials` exist and RLS is enabled on both.
- Composite foreign keys verified in the hosted schema.
- Vercel Preview deployment for commit `b86cea34be35e180adb7fab9a14d2a637592e9e7` reached READY; unauthenticated requests to `/teacher`, `/student` and `/institute/teaching` resolve to the login flow without a runtime 500.
- GitHub Application Checks on commit `3b3d21485a13b31a3011ff2c7728616312f3aadd`: PASS.\n- Latest Local Supabase + Playwright browser workflow run `50488875835`: PASS, including local migrations, database RLS/privilege tests and browser E2E.
- An earlier preview request returned 500 because the Phase 4 branch lacked the public Supabase environment variables. Branch-specific public settings have since been added; verify the newest deployment and runtime after it finishes.
- Local Supabase + Playwright E2E workflow is still running at the database-stack startup stage; RLS tests and authenticated browser flows are not yet verified. Do not treat anonymous login redirects as authenticated E2E proof.

## Remaining external pilot gates

- File uploads are not implemented yet; the current learning-material editor supports text-based notes and topic outlines only.
- The hosted role/tenant isolation checks for teacher assignment, student visibility and cross-institute access still need automated tests.
- Real SMTP/invitation delivery remains an external pilot gate from earlier phases.
- The Supabase leaked-password protection advisor warning remains a separate Auth configuration issue; no paid upgrade was made.

## Acceptance checklist

- [ ] CI lint, typecheck, unit tests and production build pass on this branch.
- [ ] Local Supabase RLS tests cover owner/admin assignment writes, teacher own-assignment reads, student matching-enrolment reads, and cross-institute denial.
- [ ] Authenticated browser tests cover assign teacher → teacher dashboard → create/edit/publish/archive material → student reads published material.
- [ ] Student A cannot read Student B's class/batch materials; teacher cannot read another teacher's private drafts.
- [ ] Preview runtime uses the correct branch-specific public Supabase configuration.
- [ ] Authenticated teacher upload, replace and remove flows pass; students can download only resources attached to published materials for their enrolled class/batch.
- [ ] No merge to main or Production deployment without separate approval.
