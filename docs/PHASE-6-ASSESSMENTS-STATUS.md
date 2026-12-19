# Phase 6 — Assessments, Quizzes & Progress

Last updated: 2026-12-19  
Branch: `phase-6-assessments-progress`  
Hosted Supabase migration: prepared in source control; not applied.  
Paid services: none required for the current multiple-choice MVP.

## Implemented in code

- Teacher assessment builder for assigned classes, batches and subjects.
- Multiple-choice questions with 2–6 options, point values and post-submission explanations.
- Assessment language metadata for English, Hindi and Odia.
- Teacher-configured attempt limit (1–5).
- Assessments are created as drafts, validated by the database, then published.
- Students see only published assessments for their active enrolled class/batch.
- Correct answer keys are stored separately from question/options and are not readable by students.
- Server-side grading through a security-definer RPC; browser submissions cannot set scores.
- Attempt count is serialized with an advisory transaction lock to prevent concurrent over-attempts.
- Student assessment history and progress summary.
- Teacher class progress page shows aggregate submitted-attempt count and overall points percentage, not individual student answers.
- Assessment answer explanations are returned only after the attempt has been submitted.

## Security and data boundaries

- Teacher can create assessments only against their own active teaching assignments.
- Draft-only policies prevent question, option and answer-key changes after publication.
- Database trigger blocks publishing assessments with no questions, fewer than two options per question, or missing answer keys.
- Student reads are filtered by published status and matching active enrollment/class/batch.
- Students cannot query the separate answer-key table.
- Students can submit only for their own active institute membership and matching enrolment.
- Attempts and responses are tenant-scoped and user-owned; teacher/admin reads are limited by institute and assigned teaching context.
- Score calculation and attempt limits are enforced server-side, not trusted from browser input.

## Validation

- Local Supabase migration and pgTAP test suite are prepared.
- Tests cover teacher ownership, student visibility, answer-key privacy, cross-institute denial, server-side scoring and attempt limits.
- Lint, TypeScript, unit tests and production build passed on the Phase 6 branch.
- Local Supabase migrations and the 14-assertion pgTAP suite passed.
- Browser E2E verified teacher quiz creation, student submission, automatic scoring, explanations and progress summary. The multi-institute selection test exposed an ambiguous relationship in the selection action; the explicit-FK fix is committed and the final rerun is pending.
- Hosted migration has not been applied.

## Remaining gates

- Run and pass lint, TypeScript, unit tests and production build.
- Run local Supabase migrations and pgTAP tests; fix all failures.
- Add authenticated browser E2E for teacher creation, student attempt submission and progress display.
- Add review/edit/archive UX for published assessments and a question bank/reuse workflow.
- Time limits, short-answer grading, detailed topic analytics and downloadable reports are future enhancements.
- No main merge or Production deployment.
