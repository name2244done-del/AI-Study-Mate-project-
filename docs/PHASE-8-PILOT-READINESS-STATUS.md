# Phase 8 — Pilot readiness & operations

Last updated: 2026-12-21  
Branch: `release/production-ready-experience`  
Hosted migrations: Phase 5 and Phase 6 remain unapplied; hosted history ends at Phase 4.  
Paid services: none enabled.

## Implemented in code

- Institute owner/admin pilot readiness page at `/institute/readiness`.
- Server-side counts for active teachers, active students, active enrolments, teacher assignments, published learning resources and published assessments.
- Server-side detection of `GEMINI_API_KEY` and optional `GEMINI_MODEL`; no key value is displayed.
- Explicit pending gates for external SMTP verification and institute pilot approval.
- Readiness checklist is linked from desktop and mobile institute navigation.
- Checklist does not send invitations, change settings, enable providers or deploy anything.

## Operations documentation

- `docs/PILOT-OPERATIONS-RUNBOOK.md` covers institute onboarding, SMTP, AI provider cost approval, privacy/consent, support, incident handling, backups/restore and release gates.

## Validation and remaining gates

- On release commit `f6e9b5e`, lint, TypeScript, auth unit tests and production build passed in GitHub Actions; Vercel Preview deployment reached READY. The local Supabase + Playwright browser E2E workflow is still running and is not yet counted as passed.
- Latest Application Checks and full local Supabase + Playwright browser E2E passed on commit `ac82a56f7aede6c7273f3d881a97a6d28c3d2e1f` (2026-12-21). Local migrations and RLS/privilege tests also passed.
- Vercel Preview configuration is now present for `GEMINI_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL` and branch-scoped `SUPABASE_SECRET_KEY` (secret values are not displayed). The latest Preview deployment for commit `58de46a9c0cb1f972852d89c621674fbd2e98a3f` reached READY. Live Gemini response, real SMTP, real institute/student pilot, provider billing and backup/restore cannot be verified from local CI alone. Hosted Supabase still reports leaked-password protection disabled and multiple-permissive-policy performance warnings; private rate-limit/platform-admin tables have RLS enabled with no policies (intentional private-schema isolation to be reviewed).
- Student AI tutoring consent withdrawal and saved-chat deletion controls are implemented on the release branch. Institute-level AI budget limits, verified cost metering and automated chat-retention schedules remain open.
- Hosted Phase 5 and Phase 6 schema migrations have not been applied; hosted migration history currently ends at Phase 4.
- Main PR #3 has already merged Phase 1–8 and triggered a Vercel Production deployment on commit `0ee1d4d`. The current release branch is Preview-only; its latest tested build is on commit `f6e9b5e`.
